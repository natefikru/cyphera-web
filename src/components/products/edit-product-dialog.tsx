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
import { Product, UpdateProductRequest } from '@/types/api';
import { DropdownMenuItem } from '@/components/ui/dropdown-menu';
import { PRODUCT_TYPES, INTERVAL_TYPES } from '@/lib/constants/products';
import { NetworkTokenSelector } from './network-token-selector';
import { NetworkOption } from '@/lib/utils/networks';
import { Switch } from '@/components/ui/switch';
import { cn } from '@/lib/utils';

interface EditProductDialogProps {
  product: Product;
  networks: NetworkOption[];
}

const productFormSchema = z
  .object({
    name: z.string().min(1, 'Name is required'),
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
    product_tokens: z.array(z.string()),
    active: z.boolean(),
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

export function EditProductDialog({ product, networks }: EditProductDialogProps) {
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
      description: product.description || '',
      product_type: product.product_type || PRODUCT_TYPES.RECURRING,
      interval_type: product.interval_type || INTERVAL_TYPES.MONTHLY,
      term_length: product.term_length || 1,
      price_in_pennies: product.price,
      product_tokens: existingTokens,
      active: product.active,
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
        merchant_paid_gas: product.merchant_paid_gas,
        active: data.active,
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

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <DropdownMenuItem onSelect={(e) => e.preventDefault()}>Edit Product</DropdownMenuItem>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[850px]">
        <DialogHeader>
          <DialogTitle>Edit Product</DialogTitle>
          <DialogDescription>
            Make changes to your product here. Click save when you&apos;re done.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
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

            {form.watch('product_type') === PRODUCT_TYPES.RECURRING && (
              <>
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
                      <FormDescription>
                        Number of billing intervals for the subscription
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </>
            )}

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
              <Button type="submit">Save Changes</Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
