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
import { cn } from '@/lib/utils';
import type { WalletResponse } from '@/types/api';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { AlertCircle, Check } from 'lucide-react';

interface CreateProductDialogProps {
  trigger: React.ReactNode;
  networks: NetworkOption[];
  wallets: WalletResponse[];
}

const productFormSchema = z
  .object({
    name: z.string().min(1, 'Name is required'),
    wallet_id: z.string(),
    new_wallet_address: z
      .string()
      .optional()
      .refine(
        (val) => {
          if (!val) return true;
          return /^0x[a-fA-F0-9]{40}$/.test(val);
        },
        {
          message:
            'Invalid Ethereum address format. Must start with 0x followed by 40 hexadecimal characters.',
        }
      )
      .transform((val) => (val ? val.toLowerCase() : val)),
    description: z.string().optional(),
    product_type: z.enum([PRODUCT_TYPES.RECURRING, PRODUCT_TYPES.ONE_OFF]),
    interval_type: z
      .enum([
        INTERVAL_TYPES.ONE_MINUTE,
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
  )
  .refine(
    (data) => {
      // Either wallet_id or new_wallet_address must be provided
      return data.wallet_id !== '' || (data.new_wallet_address && data.new_wallet_address !== '');
    },
    {
      message: 'Either select an existing wallet or enter a new wallet address',
      path: ['wallet_id'],
    }
  );

type ProductFormValues = z.infer<typeof productFormSchema>;

export function CreateProductDialog({ trigger, networks, wallets }: CreateProductDialogProps) {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const { toast } = useToast();
  const [isCreatingWallet, setIsCreatingWallet] = useState(false);
  const hasWallets = wallets.length > 0;

  const form = useForm<ProductFormValues>({
    resolver: zodResolver(productFormSchema),
    defaultValues: {
      name: '',
      description: '',
      product_type: PRODUCT_TYPES.RECURRING,
      interval_type: INTERVAL_TYPES.MONTHLY,
      term_length: 12,
      price_in_pennies: 0,
      product_tokens: [],
      wallet_id: '',
      merchant_paid_gas: false,
      new_wallet_address: '',
    },
  });

  async function createWallet(address: string) {
    try {
      const response = await fetch('/api/wallets', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          wallet_address: address,
          network_type: 'evm',
          is_primary: false,
          verified: false,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to create wallet');
      }

      const wallet = await response.json();
      return wallet.id;
    } catch (error) {
      console.error('Failed to create wallet:', error);
      throw new Error('Failed to create wallet');
    }
  }

  async function onSubmit(data: ProductFormValues) {
    try {
      console.log('Form data:', data);
      console.log('Interval type:', data.interval_type);
      console.log('Available interval types:', INTERVAL_TYPES);
      setIsCreatingWallet(true);
      let finalWalletId = data.wallet_id;

      // If a new wallet address is provided, create the wallet first
      if (data.new_wallet_address) {
        finalWalletId = await createWallet(data.new_wallet_address);
      }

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

      // Create the final product data without the new wallet fields
      const finalProductData: ProductRequest = {
        name: data.name,
        description: data.description,
        product_type: data.product_type,
        interval_type: data.interval_type,
        term_length: data.term_length,
        price_in_pennies: Math.round(data.price_in_pennies * 100),
        merchant_paid_gas: data.merchant_paid_gas,
        active: false, // Products start as inactive and must be published
        wallet_id: finalWalletId,
        product_tokens: productTokens,
        ...(data.product_type === PRODUCT_TYPES.RECURRING && {
          interval_type: data.interval_type,
          term_length: data.term_length,
        }),
      };

      const response = await fetch('/api/products', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(finalProductData),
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
        description:
          error instanceof Error ? error.message : 'Failed to create product. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setIsCreatingWallet(false);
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
              <div>
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem className="pt-[41px]">
                      <FormLabel>Name</FormLabel>
                      <FormControl>
                        <Input placeholder="Enter product name" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              <div>
                {hasWallets ? (
                  <Tabs defaultValue="existing" className="w-full">
                    <TabsList className="grid w-full grid-cols-2">
                      <TabsTrigger value="existing">Existing Wallet</TabsTrigger>
                      <TabsTrigger value="new">New Wallet</TabsTrigger>
                    </TabsList>
                    <TabsContent value="existing">
                      <FormField
                        control={form.control}
                        name="wallet_id"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Select Wallet</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                              <FormControl>
                                <SelectTrigger>
                                  <SelectValue placeholder="Select a wallet" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                {wallets.map((wallet) => (
                                  <SelectItem key={wallet.id} value={wallet.id}>
                                    {wallet.nickname || wallet.wallet_address}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <FormDescription>Choose an existing wallet</FormDescription>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </TabsContent>
                    <TabsContent value="new">
                      <FormField
                        control={form.control}
                        name="new_wallet_address"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>New Wallet Address</FormLabel>
                            <FormControl>
                              <div className="relative">
                                <Input
                                  placeholder="0x..."
                                  {...field}
                                  className={cn(
                                    'font-mono',
                                    field.value &&
                                      !/^0x[a-fA-F0-9]{40}$/.test(field.value) &&
                                      'border-red-500 focus-visible:ring-red-500',
                                    field.value &&
                                      /^0x[a-fA-F0-9]{40}$/.test(field.value) &&
                                      'border-green-500 focus-visible:ring-green-500'
                                  )}
                                />
                                {field.value &&
                                  (!/^0x[a-fA-F0-9]{40}$/.test(field.value) ? (
                                    <AlertCircle className="h-4 w-4 text-red-500 absolute right-3 top-3" />
                                  ) : (
                                    <Check className="h-4 w-4 text-green-500 absolute right-3 top-3" />
                                  ))}
                              </div>
                            </FormControl>
                            <FormDescription>
                              Enter your Ethereum wallet address (0x followed by 40 characters)
                            </FormDescription>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </TabsContent>
                  </Tabs>
                ) : (
                  <FormField
                    control={form.control}
                    name="new_wallet_address"
                    render={({ field }) => (
                      <FormItem className="pt-[41px]">
                        <FormLabel>Wallet Address</FormLabel>
                        <FormControl>
                          <div className="relative">
                            <Input
                              placeholder="0x..."
                              {...field}
                              className={cn(
                                'font-mono',
                                field.value &&
                                  !/^0x[a-fA-F0-9]{40}$/.test(field.value) &&
                                  'border-red-500 focus-visible:ring-red-500',
                                field.value &&
                                  /^0x[a-fA-F0-9]{40}$/.test(field.value) &&
                                  'border-green-500 focus-visible:ring-green-500'
                              )}
                            />
                            {field.value &&
                              (!/^0x[a-fA-F0-9]{40}$/.test(field.value) ? (
                                <AlertCircle className="h-4 w-4 text-red-500 absolute right-3 top-3" />
                              ) : (
                                <Check className="h-4 w-4 text-green-500 absolute right-3 top-3" />
                              ))}
                          </div>
                        </FormControl>
                        <FormDescription>
                          Enter your Ethereum wallet address (0x followed by 40 characters)
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                )}
              </div>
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
                  <FormLabel>Accepted Token Options</FormLabel>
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
              <Button type="submit" disabled={isCreatingWallet}>
                {isCreatingWallet ? 'Creating...' : 'Create Product'}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
