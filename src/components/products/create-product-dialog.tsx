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
  DialogTrigger,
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
import { ProductRequest } from '@/types/api';
import { PRODUCT_TYPES, INTERVAL_TYPES } from '@/lib/constants/products';
import { NetworkTokenSelector } from './network-token-selector';
import { NetworkOption } from '@/lib/utils/networks';
import { Switch } from '@/components/ui/switch';
import { cn } from '@/lib/utils';
import type { WalletResponse } from '@/types/api';

interface CreateProductDialogProps {
  trigger: React.ReactNode;
  networks: NetworkOption[];
  wallets: WalletResponse[];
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
        INTERVAL_TYPES.DAILY,
        INTERVAL_TYPES.WEEKLY,
        INTERVAL_TYPES.MONTHLY,
        INTERVAL_TYPES.YEARLY,
      ])
      .optional(),
    term_length: z.number().optional(),
    price_in_pennies: z.number().min(0, 'Price must be greater than or equal to 0'),
    image_url: z.string().optional(),
    url: z.string().optional(),
    merchant_paid_gas: z.boolean(),
    active: z.boolean(),
    metadata: z.record(z.unknown()).optional(),
    product_tokens: z.array(z.string()),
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

export function CreateProductDialog({ trigger, networks, wallets }: CreateProductDialogProps) {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const { toast } = useToast();

  const form = useForm<ProductFormValues>({
    resolver: zodResolver(productFormSchema),
    defaultValues: {
      name: '',
      description: '',
      product_type: PRODUCT_TYPES.RECURRING,
      interval_type: INTERVAL_TYPES.MONTHLY,
      term_length: 1,
      price_in_pennies: 0,
      product_tokens: [],
      active: true,
      wallet_id: '',
      merchant_paid_gas: false,
    },
  });

  async function onSubmit(data: ProductFormValues) {
    try {
      // Transform selected tokens into the API format
      const productTokens = data.product_tokens.map((token) => {
        const [networkId, tokenId] = token.split(':');
        return {
          product_id: '', // This will be set by the API
          network_id: networkId,
          token_id: tokenId,
          active: true,
        };
      });

      const productData: ProductRequest = {
        ...data,
        price_in_pennies: Math.round(data.price_in_pennies * 100),
        merchant_paid_gas: data.merchant_paid_gas,
        active: data.active,
        ...(data.product_type === PRODUCT_TYPES.RECURRING && {
          interval_type: data.interval_type,
          term_length: data.term_length,
        }),
        product_tokens: productTokens,
      };

      const response = await fetch('/api/products', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(productData),
      });

      if (!response.ok) {
        throw new Error('Failed to create product');
      }

      toast({
        title: 'Success',
        description: 'Product created successfully',
      });

      setOpen(false);
      form.reset();
      router.refresh();
    } catch (error) {
      console.error('Failed to create product:', error);
      toast({
        title: 'Error',
        description: 'Failed to create product. Please try again.',
        variant: 'destructive',
      });
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="sm:max-w-[850px]">
        <DialogHeader>
          <DialogTitle>Create Product</DialogTitle>
          <DialogDescription>
            Add a new product to your workspace. Click save when you&apos;re done.
          </DialogDescription>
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
                      <Input placeholder="Enter product name" {...field} />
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
                              {wallet.ens ? (
                                <span className="text-sm font-medium">{wallet.ens}</span>
                              ) : (
                                <code className="text-sm font-mono">{wallet.wallet_address}</code>
                              )}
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

            {/* Product Type and Price - Second Row */}
            <div className="grid grid-cols-2 gap-4">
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
              <FormField
                control={form.control}
                name="price_in_pennies"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Price (USD)</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        step="0.01"
                        placeholder="0.00"
                        {...field}
                        onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                      />
                    </FormControl>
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

            {/* Active Status - Full Width */}
            <FormField
              control={form.control}
              name="active"
              render={({ field }) => (
                <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                  <div className="space-y-0.5">
                    <FormLabel className="text-base">Active Status</FormLabel>
                    <FormDescription>Enable or disable this product</FormDescription>
                  </div>
                  <FormControl>
                    <Switch
                      checked={field.value}
                      onCheckedChange={field.onChange}
                      className={cn(
                        'data-[state=checked]:bg-green-500 data-[state=checked]:hover:bg-green-600',
                        'data-[state=unchecked]:bg-red-500 data-[state=unchecked]:hover:bg-red-600'
                      )}
                    />
                  </FormControl>
                </FormItem>
              )}
            />

            <DialogFooter>
              <Button type="submit">Create Product</Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
