'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  FormDescription,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useToast } from '@/components/ui/use-toast';
import { Product, UpdateProductRequest } from '@/types/api';
import { DropdownMenuItem } from '@/components/ui/dropdown-menu';
import { PRODUCT_TYPES, INTERVAL_TYPES } from '@/lib/constants/products';
import { NetworkTokenSelector } from './network-token-selector';
import type { NetworkResponse, WalletResponse } from '@/types/api';

interface EditProductDialogProps {
  product: Product;
  networks: NetworkResponse[];
  wallets: WalletResponse[];
  supportedCurrencies: readonly string[];
  defaultCurrency: string;
}

const productFormSchema = z
  .object({
    name: z.string().min(1, 'Name is required'),
    wallet_id: z.string().min(1, 'A receiving wallet must be selected'),
    description: z.string().optional(),
    product_type: z.enum([PRODUCT_TYPES.RECURRING, PRODUCT_TYPES.ONE_OFF]),
    interval_type: z
      .enum([
        INTERVAL_TYPES.FIVE_MINUTES,
        INTERVAL_TYPES.ONE_MINUTE,
        INTERVAL_TYPES.DAILY,
        INTERVAL_TYPES.WEEKLY,
        INTERVAL_TYPES.MONTHLY,
        INTERVAL_TYPES.YEARLY,
      ])
      .optional(),
    term_length: z.number().optional(),
    price_in_pennies: z
      .number()
      .min(0, 'Price must be greater than or equal to 0')
      .refine(
        (val) => {
          const decimals = val.toString().split('.')[1]?.length || 0;
          return decimals <= 2;
        },
        {
          message: 'Price cannot have more than 2 decimal places',
        }
      ),
    product_tokens: z.array(z.string()),
    merchant_paid_gas: z.boolean().optional(),
    currency: z.string().min(1, 'Currency is required'),
  })
  .refine(
    (data) => {
      if (data.product_type === PRODUCT_TYPES.RECURRING) {
        return data.interval_type && data.term_length;
      }
      return true;
    },
    {
      message: 'Interval type and term length are required for recurring products',
      path: ['interval_type'],
    }
  );

type ProductFormValues = z.infer<typeof productFormSchema>;

export function EditProductDialog({
  product,
  networks,
  wallets,
  supportedCurrencies,
  defaultCurrency,
}: EditProductDialogProps) {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const { toast } = useToast();

  // Convert existing product tokens to the format expected by the selector
  const existingTokens =
    product.product_tokens?.map((token) => `${token.network_id}:${token.token_id}`) || [];

  const form = useForm<ProductFormValues>({
    resolver: zodResolver(productFormSchema),
    defaultValues: {
      name: product.name,
      wallet_id: product.wallet_id,
      description: product.description || '',
      product_type: product.product_type || PRODUCT_TYPES.RECURRING,
      interval_type: product.interval_type || INTERVAL_TYPES.MONTHLY,
      term_length: product.term_length || 1,
      price_in_pennies: product.price_in_pennies / 100,
      product_tokens: existingTokens,
      merchant_paid_gas: product.merchant_paid_gas,
      currency: product.currency || defaultCurrency,
    },
  });

  async function onSubmit(data: ProductFormValues) {
    try {
      // Transform selected tokens into the API format
      const productTokens = data.product_tokens.map((token) => {
        const [networkId, tokenId] = token.split(':');
        return {
          product_id: product.id,
          network_id: networkId,
          token_id: tokenId,
          active: true,
        };
      });

      const productData: UpdateProductRequest = {
        ...data,
        price_in_pennies: Math.round(data.price_in_pennies * 100),
        merchant_paid_gas: data.merchant_paid_gas,
        active: false, // Products start as inactive and must be published
        currency: data.currency,
        ...(data.product_type === PRODUCT_TYPES.RECURRING && {
          interval_type: data.interval_type,
          term_length: data.term_length,
        }),
        product_tokens: productTokens,
      };

      const response = await fetch(`/api/products/${product.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(productData),
      });

      if (!response.ok) {
        throw new Error('Failed to update product');
      }

      toast({
        title: 'Success',
        description: 'Product updated successfully',
      });

      setOpen(false);
      router.refresh();
    } catch (error) {
      console.error('Failed to update product:', error);
      toast({
        title: 'Error',
        description: 'Failed to update product. Please try again.',
        variant: 'destructive',
      });
    }
  }

  const handleOpenChange = (newOpen: boolean) => {
    setOpen(newOpen);
    if (!newOpen) {
      form.reset(); // Reset form when dialog closes
    }
  };

  return (
    <>
      <DropdownMenuItem
        onSelect={(e) => {
          e.preventDefault();
          handleOpenChange(true);
        }}
      >
        Edit Product
      </DropdownMenuItem>
      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle>Edit Product</DialogTitle>
            <DialogDescription>Update product details.</DialogDescription>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              {/* Name and Wallet Selection - First Row */}
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Name</FormLabel>
                      <FormControl>
                        <Input placeholder="Product name" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="wallet_id"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Receiving Wallet</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select a receiving wallet" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {wallets.map((wallet) => (
                            <SelectItem key={wallet.id} value={wallet.id}>
                              <div className="flex items-center justify-between w-full">
                                <code className="text-sm font-mono">{wallet.wallet_address}</code>
                                {wallet.nickname && (
                                  <span className="text-sm text-muted-foreground ml-2">
                                    ({wallet.nickname})
                                  </span>
                                )}
                              </div>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {/* Description - Full Width */}
              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Description</FormLabel>
                    <FormControl>
                      <Textarea placeholder="Enter product description" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Product Type - New Row (Full Width) */}
              <FormField
                control={form.control}
                name="product_type"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Product Type</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select a product type" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value={PRODUCT_TYPES.ONE_OFF}>One Time</SelectItem>
                        <SelectItem value={PRODUCT_TYPES.RECURRING}>Recurring</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Currency and Price - Second Row */}
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="currency"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Currency</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select currency" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {supportedCurrencies.map((currencyCode) => (
                            <SelectItem key={currencyCode} value={currencyCode}>
                              {currencyCode}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="price_in_pennies"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Price</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          step="0.01"
                          min="0"
                          placeholder="0.00"
                          {...field}
                          onChange={(e) => {
                            const value = e.target.value;
                            if (/^\d*\.?\d{0,2}$/.test(value)) {
                              field.onChange(parseFloat(value) || 0);
                            }
                          }}
                        />
                      </FormControl>
                      <FormDescription>
                        Enter price with up to 2 decimal places (e.g., 10.99)
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {/* Recurring Product Fields */}
              {form.watch('product_type') === PRODUCT_TYPES.RECURRING && (
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="interval_type"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Billing Interval</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select billing interval" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value={INTERVAL_TYPES.MONTHLY}>Monthly</SelectItem>
                            <SelectItem value={INTERVAL_TYPES.YEARLY}>Yearly</SelectItem>
                            <SelectItem value={INTERVAL_TYPES.WEEKLY}>Weekly</SelectItem>
                            <SelectItem value={INTERVAL_TYPES.DAILY}>Daily</SelectItem>
                            <SelectItem value={INTERVAL_TYPES.FIVE_MINUTES}>5 Minutes</SelectItem>
                            <SelectItem value={INTERVAL_TYPES.ONE_MINUTE}>1 Minute</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="term_length"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Term Length</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            placeholder="Enter number of billing intervals"
                            {...field}
                            onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              )}

              {/* Payment Methods - Full Width */}
              <FormField
                control={form.control}
                name="product_tokens"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Accepted Payment Methods</FormLabel>
                    <FormControl>
                      <NetworkTokenSelector
                        networks={networks}
                        value={field.value}
                        onChange={field.onChange}
                      />
                    </FormControl>
                    <FormDescription>
                      Select the networks and tokens that can be used for payment.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <DialogFooter>
                <Button variant="outline" type="button" onClick={() => handleOpenChange(false)}>
                  Cancel
                </Button>
                <Button type="submit">Update Product</Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </>
  );
}
