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
import { Plus } from 'lucide-react';
import { NetworkType } from '@/types/api';
import { useRouter } from 'next/navigation';

// Form validation schema
const addWalletSchema = z.object({
  wallet_address: z.string().min(1, 'Wallet address is required'),
  nickname: z.string().optional(),
  ens: z.string().optional(),
});

type AddWalletFormData = z.infer<typeof addWalletSchema>;

export function AddWalletDialog() {
  const [open, setOpen] = useState(false);
  const { toast } = useToast();
  const router = useRouter();

  const form = useForm<AddWalletFormData>({
    resolver: zodResolver(addWalletSchema),
    defaultValues: {
      wallet_address: '',
      nickname: '',
      ens: '',
    },
  });

  const handleSubmit = async (data: AddWalletFormData) => {
    try {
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
      setOpen(false);
      form.reset();
      toast({
        title: 'Success',
        description: `Wallet ${wallet.nickname || wallet.wallet_address} added successfully`,
      });
      router.refresh();
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Failed to add wallet. Please try again.';
      toast({
        title: 'Error',
        description: message,
        variant: 'destructive',
      });
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="flex items-center gap-2">
          <Plus className="h-4 w-4" />
          Add Wallet
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Add Wallet</DialogTitle>
          <DialogDescription>
            Add a new wallet to your account. Enter the wallet details below.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="wallet_address"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Wallet Address</FormLabel>
                  <FormControl>
                    <Input placeholder="0x..." {...field} />
                  </FormControl>
                  <FormDescription>Enter your Ethereum wallet address</FormDescription>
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

            <FormField
              control={form.control}
              name="ens"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>ENS Name (Optional)</FormLabel>
                  <FormControl>
                    <Input placeholder="example.eth" {...field} />
                  </FormControl>
                  <FormDescription>Your ENS domain name if you have one</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <DialogFooter>
              <Button type="submit">Add Wallet</Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
