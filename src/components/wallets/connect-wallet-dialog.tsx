'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { useToast } from '@/components/ui/use-toast';
import { Plus, AlertCircle } from 'lucide-react';
import { NetworkType } from '@/types/api';
import { cn } from '@/lib/utils';

// Helper function to validate Ethereum address
const isValidEthereumAddress = (address: string): boolean => {
  return /^0x[a-fA-F0-9]{40}$/.test(address);
};

// Form validation schema
const addWalletSchema = z.object({
  wallet_address: z
    .string()
    .min(1, 'Wallet address is required')
    .regex(/^0x[a-fA-F0-9]{40}$/, {
      message: '',
    })
    .transform((val) => val.toLowerCase()),
  nickname: z.string().optional(),
});

type AddWalletFormData = z.infer<typeof addWalletSchema>;

interface AddWalletDialogProps {
  onWalletCreated?: () => Promise<void>;
}

export function AddWalletDialog({ onWalletCreated }: AddWalletDialogProps) {
  const [isOpen, setIsOpen] = useState(false);
  const { toast } = useToast();
  const [isValidating, setIsValidating] = useState(false);

  const form = useForm<AddWalletFormData>({
    resolver: zodResolver(addWalletSchema),
    defaultValues: {
      wallet_address: '',
      nickname: '',
    },
    mode: 'onChange', // Enable real-time validation
  });

  const watchedAddress = form.watch('wallet_address');
  const isAddressValid = isValidEthereumAddress(watchedAddress);

  const onSubmit = async (data: AddWalletFormData) => {
    try {
      setIsValidating(true);

      if (!isValidEthereumAddress(data.wallet_address)) {
        toast({
          title: 'Invalid Address',
          description: 'Please enter a valid Ethereum address.',
          variant: 'destructive',
        });
        return;
      }

      // Add default values for removed fields
      const fullData = {
        ...data,
        network_type: NetworkType.EVM,
        is_primary: false,
        verified: false,
      };

      const response = await fetch('/api/wallets', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(fullData),
      });

      if (!response.ok) {
        throw new Error('Failed to add wallet');
      }

      const wallet = await response.json();
      setIsOpen(false);
      form.reset();
      toast({
        title: 'Success',
        description: `Wallet ${wallet.nickname || wallet.wallet_address} added successfully`,
      });
      await onWalletCreated?.();
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Failed to add wallet. Please try again.';
      toast({
        title: 'Error',
        description: message,
        variant: 'destructive',
      });
    } finally {
      setIsValidating(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button className="flex items-center gap-2">
          <Plus className="h-4 w-4" />
          Connect Wallet
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Connect a Wallet</DialogTitle>
          <DialogDescription>Connect a wallet to start accepting payments.</DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="wallet_address"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Wallet Address</FormLabel>
                  <FormControl>
                    <div className="relative">
                      <Input
                        placeholder="0x..."
                        {...field}
                        className={cn(
                          'font-mono',
                          watchedAddress &&
                            !isAddressValid &&
                            'border-red-500 focus-visible:ring-red-500',
                          watchedAddress &&
                            isAddressValid &&
                            'border-green-500 focus-visible:ring-green-500'
                        )}
                      />
                      {watchedAddress && !isAddressValid && (
                        <AlertCircle className="h-4 w-4 text-red-500 absolute right-3 top-3" />
                      )}
                    </div>
                  </FormControl>
                  <FormDescription>
                    Enter your Ethereum wallet address (0x followed by 40 characters)
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="nickname"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Nickname (Optional)</FormLabel>
                  <FormControl>
                    <Input placeholder="My Main Wallet" {...field} />
                  </FormControl>
                  <FormDescription>A friendly name for this wallet</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <DialogFooter>
              <Button type="submit" disabled={!isAddressValid || isValidating}>
                Connect Wallet
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
