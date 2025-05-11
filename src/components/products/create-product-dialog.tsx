'use client';

import { useState, useEffect } from 'react';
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
import { PRICE_TYPES, INTERVAL_TYPES } from '@/lib/constants/products';
import { NetworkTokenSelector } from './network-token-selector';
import { cn } from '@/lib/utils';
import type { WalletResponse } from '@/types/wallet';
import { CreateProductRequest, CreatePriceRequest } from '@/types/product';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { AlertCircle, Check } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { NetworkWithTokensResponse } from '@/types/network';

interface CreateProductDialogProps {
  trigger: React.ReactNode;
  networks: NetworkWithTokensResponse[];
  wallets: WalletResponse[];
  supportedCurrencies: readonly string[];
  defaultCurrency: string;
}

const productFormSchema = z
  .object({
    name: z.string().min(1, 'Name is required'),
    wallet_id: z.string().optional(),
    new_wallet_address: z
      .string()
      .optional()
      .refine((val) => !val || /^0x[a-fA-F0-9]{40}$/.test(val), {
        message: 'Invalid address format. Must start with 0x followed by 40 hex characters.',
      })
      .transform((val) => (val ? val.toLowerCase() : undefined)),
    new_wallet_network_id: z.string().optional(),
    description: z.string().optional(),
    image_url: z.string().url('Invalid URL').optional().or(z.literal('')),
    url: z.string().url('Invalid URL').optional().or(z.literal('')),
    metadata: z.record(z.unknown()).optional(),
    product_tokens: z.array(z.string()).min(1, 'At least one payment option is required'),
    active: z.boolean(),

    priceDetails: z.object({
      type: z.enum([PRICE_TYPES.RECURRING, PRICE_TYPES.ONE_OFF]),
      nickname: z.string().optional(),
      currency: z.string().min(1, 'Currency is required'),
      unit_amount_in_pennies: z.coerce.number().min(0, 'Price must be >= 0'),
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
      interval_count: z.coerce.number().positive('Interval count must be positive').optional(),
      term_length: z.coerce.number().positive('Term length must be positive').optional(),
      active: z.boolean(),
    }),
  })
  .refine(
    (data) => {
      if (data.priceDetails.type === PRICE_TYPES.RECURRING) {
        return (
          !!data.priceDetails.interval_type &&
          !!data.priceDetails.term_length &&
          !!data.priceDetails.interval_count
        );
      }
      return true;
    },
    {
      message: 'Interval type, interval count, and term length are required for recurring products',
      path: ['priceDetails.interval_type'],
    }
  )
  .superRefine((data, ctx) => {
    const hasExistingWallet = !!data.wallet_id;
    const hasNewWalletAddress = !!data.new_wallet_address;
    const hasNewWalletNetwork = !!data.new_wallet_network_id;

    if (!hasExistingWallet && !hasNewWalletAddress) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Select an existing wallet or enter a new wallet address.',
        path: ['wallet_id'],
      });
    }
    if (hasExistingWallet && hasNewWalletAddress) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Cannot select an existing wallet and add a new one.',
        path: ['new_wallet_address'],
      });
    }
    if (hasNewWalletAddress && !hasNewWalletNetwork) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Network selection is required for a new wallet address.',
        path: ['new_wallet_network_id'],
      });
    }
  });

type ProductFormValues = z.infer<typeof productFormSchema>;

export function CreateProductDialog({
  trigger,
  networks,
  wallets,
  supportedCurrencies,
  defaultCurrency,
}: CreateProductDialogProps) {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const hasWallets = wallets.length > 0;
  const [activeTab, setActiveTab] = useState(hasWallets ? 'existing' : 'new');
  const [isInitialLoad, setIsInitialLoad] = useState(true);

  const form = useForm<ProductFormValues>({
    resolver: zodResolver(productFormSchema),
    mode: 'onSubmit',
    defaultValues: {
      name: '',
      description: '',
      active: false,
      product_tokens: [],
      wallet_id: undefined,
      new_wallet_address: undefined,
      new_wallet_network_id: undefined,
      image_url: '',
      url: '',
      priceDetails: {
        type: PRICE_TYPES.RECURRING,
        nickname: '',
        currency: defaultCurrency,
        unit_amount_in_pennies: 0,
        interval_type: INTERVAL_TYPES.MONTHLY,
        interval_count: 1,
        term_length: 12,
        active: true,
      },
    },
  });

  useEffect(() => {
    // Skip the trigger on the initial component load
    if (isInitialLoad) {
      setIsInitialLoad(false);
      return;
    }
    if (activeTab === 'existing') {
      form.setValue('new_wallet_address', undefined);
      form.setValue('new_wallet_network_id', undefined);
    } else {
      form.setValue('wallet_id', undefined);
    }
  }, [activeTab, form, isInitialLoad]);

  const networkOptionsForSelector: NetworkWithTokensResponse[] = networks;

  async function createWallet(address: string, networkId: string): Promise<string> {
    setIsSubmitting(true);
    try {
      const response = await fetch('/api/wallets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          wallet_address: address,
          network_id: networkId,
          is_primary: false,
          verified: false,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || 'Failed to create wallet');
      }
      const wallet = await response.json();
      toast({
        title: 'New Wallet Created',
        description: `Wallet ${address.substring(0, 6)}... added.`,
      });
      router.refresh();
      return wallet.id;
    } catch (error) {
      console.error('Failed to create wallet:', error);
      toast({
        title: 'Wallet Creation Error',
        description: error instanceof Error ? error.message : 'Unknown error',
        variant: 'destructive',
      });
      throw error;
    } finally {
    }
  }

  async function onSubmit(data: ProductFormValues) {
    setIsSubmitting(true);
    let finalWalletId = data.wallet_id;

    try {
      if (data.new_wallet_address && data.new_wallet_network_id) {
        finalWalletId = await createWallet(data.new_wallet_address, data.new_wallet_network_id!);
      } else if (!finalWalletId) {
        toast({
          title: 'Validation Error',
          description: 'Please select or add a wallet.',
          variant: 'destructive',
        });
        setIsSubmitting(false);
        return;
      }

      const walletNetworkId =
        data.new_wallet_network_id || wallets.find((w) => w.id === finalWalletId)?.network_id;

      if (!walletNetworkId) {
        toast({
          title: 'Wallet Error',
          description: 'Could not determine the network for the selected payout wallet.',
          variant: 'destructive',
        });
        setIsSubmitting(false);
        return;
      }

      const productTokenNetworkIds = new Set(
        data.product_tokens.map((tokenString: string) => tokenString.split(':')[0])
      );

      if (!productTokenNetworkIds.has(walletNetworkId)) {
        toast({
          title: 'Network Mismatch',
          description:
            'The payout wallet must be on a network selected in the Accepted Token Options.',
          variant: 'destructive',
        });
        form.setError('wallet_id', { message: 'Network mismatch' });
        form.setError('new_wallet_network_id', { message: 'Network mismatch' });
        setIsSubmitting(false);
        return;
      }

      const productTokensPayload = data.product_tokens.map((token: string) => {
        const [networkId, tokenId] = token.split(':');
        return {
          network_id: networkId,
          token_id: tokenId,
          active: true,
        };
      });

      const priceToCreate: CreatePriceRequest = {
        type: data.priceDetails.type,
        nickname: data.priceDetails.nickname || undefined,
        currency: data.priceDetails.currency,
        unit_amount_in_pennies: data.priceDetails.unit_amount_in_pennies,
        interval_type:
          data.priceDetails.type === PRICE_TYPES.RECURRING
            ? data.priceDetails.interval_type!
            : undefined,
        interval_count:
          data.priceDetails.type === PRICE_TYPES.RECURRING
            ? data.priceDetails.interval_count!
            : undefined,
        term_length:
          data.priceDetails.type === PRICE_TYPES.RECURRING
            ? data.priceDetails.term_length!
            : undefined,
        active: data.priceDetails.active,
        metadata: undefined,
      };

      const finalProductData: CreateProductRequest = {
        name: data.name,
        description: data.description || undefined,
        prices: [priceToCreate],
        active: data.active,
        wallet_id: finalWalletId!,
        product_tokens: productTokensPayload as any,
        image_url: data.image_url || undefined,
        url: data.url || undefined,
        metadata: data.metadata || undefined,
      };

      const response = await fetch('/api/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(finalProductData),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || 'Failed to create product');
      }

      toast({ title: 'Success', description: 'Product created successfully' });
      setOpen(false);
      form.reset();
      router.refresh();
    } catch (error) {
      console.error('Failed to create product:', error);
      if (!(error instanceof Error && error.message.includes('Failed to create wallet'))) {
        toast({
          title: 'Error',
          description: error instanceof Error ? error.message : 'Please try again.',
          variant: 'destructive',
        });
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="sm:max-w-[850px]">
        <DialogHeader>
          <DialogTitle>Create Product</DialogTitle>
          <DialogDescription>
            Add a new product. Click save when you&apos;re done.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <div className="grid grid-cols-2 gap-4 items-start">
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
              <div>
                {hasWallets ? (
                  <Tabs
                    defaultValue={activeTab}
                    value={activeTab}
                    onValueChange={setActiveTab}
                    className="w-full"
                  >
                    <TabsList className="grid w-full grid-cols-2">
                      <TabsTrigger value="existing" disabled={isSubmitting}>
                        Existing Wallet
                      </TabsTrigger>
                      <TabsTrigger value="new" disabled={isSubmitting}>
                        New Wallet
                      </TabsTrigger>
                    </TabsList>
                    <TabsContent value="existing" className="mt-4">
                      <FormField
                        control={form.control}
                        name="wallet_id"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Select Existing Wallet</FormLabel>
                            <Select
                              onValueChange={(value) => field.onChange(value || undefined)}
                              value={field.value || ''}
                              disabled={activeTab !== 'existing' || isSubmitting}
                            >
                              <FormControl>
                                <SelectTrigger>
                                  <SelectValue placeholder="Select a wallet" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                {wallets.map((wallet) => (
                                  <SelectItem key={wallet.id} value={wallet.id}>
                                    <div className="flex items-center justify-between w-full">
                                      <span>{wallet.nickname || wallet.wallet_address}</span>
                                      <Badge variant="secondary" className="ml-2 text-xs">
                                        {networks.find((n) => n.network.id === wallet.network_id)
                                          ?.network.name || 'Unknown'}
                                        {networks.find((n) => n.network.id === wallet.network_id)
                                          ?.network.is_testnet
                                          ? ' (Testnet)'
                                          : ''}
                                      </Badge>
                                    </div>
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </TabsContent>
                    <TabsContent value="new" className="mt-4">
                      <div className="space-y-4">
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
                                    value={field.value || ''}
                                    disabled={activeTab !== 'new' || isSubmitting}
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
                              <FormDescription>Address (0x...) for payouts</FormDescription>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name="new_wallet_network_id"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Network for New Wallet</FormLabel>
                              <Select
                                onValueChange={(value) => field.onChange(value || undefined)}
                                value={field.value || ''}
                                disabled={
                                  activeTab !== 'new' ||
                                  !form.watch('new_wallet_address') ||
                                  isSubmitting
                                }
                              >
                                <FormControl>
                                  <SelectTrigger>
                                    <SelectValue placeholder="Select network" />
                                  </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                  {networks.map((network) => (
                                    <SelectItem key={network.network.id} value={network.network.id}>
                                      <div className="flex items-center justify-between w-full">
                                        <span>{network.network.name}</span>
                                        {network.network.is_testnet && (
                                          <Badge variant="outline" className="ml-2 text-xs">
                                            Testnet
                                          </Badge>
                                        )}
                                      </div>
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                              <FormDescription>Required for new address</FormDescription>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                    </TabsContent>
                  </Tabs>
                ) : (
                  <div className="space-y-4 pt-[41px]">
                    <FormField
                      control={form.control}
                      name="new_wallet_address"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Payout Wallet Address</FormLabel>
                          <FormControl>
                            <div className="relative">
                              <Input
                                placeholder="0x..."
                                {...field}
                                value={field.value || ''}
                                disabled={isSubmitting}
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
                          <FormDescription>Address (0x...) for payouts</FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="new_wallet_network_id"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Network for New Wallet</FormLabel>
                          <Select
                            onValueChange={(value) => field.onChange(value || undefined)}
                            value={field.value || ''}
                            disabled={!form.watch('new_wallet_address') || isSubmitting}
                          >
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select network" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {networks.map((network) => (
                                <SelectItem key={network.network.id} value={network.network.id}>
                                  <div className="flex items-center justify-between w-full">
                                    <span>{network.network.name}</span>
                                    {network.network.is_testnet && (
                                      <Badge variant="outline" className="ml-2 text-xs">
                                        Testnet
                                      </Badge>
                                    )}
                                  </div>
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <FormDescription>Required for new address</FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                )}
              </div>
            </div>

            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Description</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Enter product description"
                      {...field}
                      value={field.value || ''}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="priceDetails.type"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Product Type</FormLabel>
                    <Select
                      onValueChange={field.onChange}
                      defaultValue={field.value}
                      disabled={isSubmitting}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select a product type" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value={PRICE_TYPES.ONE_OFF}>One Time</SelectItem>
                        <SelectItem value={PRICE_TYPES.RECURRING}>Recurring</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="priceDetails.currency"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Currency</FormLabel>
                    <Select
                      onValueChange={field.onChange}
                      defaultValue={field.value}
                      disabled={isSubmitting}
                    >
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
            </div>

            <FormField
              control={form.control}
              name="priceDetails.unit_amount_in_pennies"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>
                    Price (in {form.watch('priceDetails.currency')?.toUpperCase() || ''} Pennies)
                  </FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      step="1"
                      placeholder="0"
                      {...field}
                      value={field.value ?? ''}
                      onChange={(e) => field.onChange(parseInt(e.target.value, 10) || 0)}
                      disabled={isSubmitting}
                    />
                  </FormControl>
                  <FormDescription>
                    Enter the price in the smallest unit (e.g., pennies for USD).
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            {form.watch('priceDetails.type') === PRICE_TYPES.RECURRING && (
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="priceDetails.interval_type"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Billing Interval</FormLabel>
                      <Select
                        onValueChange={field.onChange}
                        value={field.value || INTERVAL_TYPES.MONTHLY}
                        disabled={isSubmitting}
                      >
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
                  name="priceDetails.term_length"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Term Length (# Intervals)</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          placeholder="12"
                          {...field}
                          value={field.value || ''}
                          onChange={(e) => field.onChange(e.target.valueAsNumber || undefined)}
                          disabled={isSubmitting}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="priceDetails.interval_count"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Interval Count</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          placeholder="1"
                          {...field}
                          value={field.value || ''}
                          onChange={(e) => field.onChange(e.target.valueAsNumber || undefined)}
                          disabled={isSubmitting}
                        />
                      </FormControl>
                      <FormDescription>
                        Number of intervals per billing cycle (e.g., 1 for monthly).
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            )}

            <FormField
              control={form.control}
              name="product_tokens"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Accepted Token Options</FormLabel>
                  <FormControl>
                    <NetworkTokenSelector
                      networks={networkOptionsForSelector}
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
              <Button
                type="button"
                variant="ghost"
                onClick={() => setOpen(false)}
                disabled={isSubmitting}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting || !form.formState.isValid}>
                {isSubmitting ? 'Creating...' : 'Create Product'}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
