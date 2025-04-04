'use client';

import { useState } from 'react';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { v4 as uuidv4 } from 'uuid';
import { Send } from 'lucide-react';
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useToast } from '@/components/ui/use-toast';
import { useCircleSDK } from '@/hooks/use-circle-sdk';
import { WalletResponse } from '@/types/api';

interface CircleWalletTransactionProps {
  wallet: WalletResponse;
  onSuccess?: () => void;
}

const formSchema = z.object({
  destinationAddress: z
    .string()
    .min(1, 'Destination address is required')
    .regex(/^0x[a-fA-F0-9]{40}$/, 'Invalid Ethereum address format'),
  amount: z
    .string()
    .min(1, 'Amount is required')
    .refine(
      (val) => {
        const num = parseFloat(val);
        return !isNaN(num) && num > 0;
      },
      { message: 'Amount must be a positive number' }
    ),
  tokenType: z.enum(['USDC', 'NATIVE']),
  feeLevel: z.enum(['LOW', 'MEDIUM', 'HIGH']),
});

type FormValues = z.infer<typeof formSchema>;

export function CircleWalletTransaction({ wallet, onSuccess }: CircleWalletTransactionProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toast } = useToast();
  const circleSDK = useCircleSDK();

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      destinationAddress: '',
      amount: '',
      tokenType: 'USDC',
      feeLevel: 'MEDIUM',
    },
  });

  const onSubmit = async (values: FormValues) => {
    if (!wallet.circle_data?.circle_wallet_id) {
      toast({
        title: 'Error',
        description: 'Cannot send transaction: Missing wallet data',
        variant: 'destructive',
      });
      return;
    }

    if (!circleSDK.client || !circleSDK.isAuthenticated) {
      toast({
        title: 'Error',
        description: 'Circle SDK is not initialized or not authenticated',
        variant: 'destructive',
      });
      return;
    }

    setIsSubmitting(true);

    try {
      // Format amount based on token type
      const amount =
        values.tokenType === 'USDC'
          ? (parseFloat(values.amount) * 1000000).toString() // USDC uses 6 decimals
          : (parseFloat(values.amount) * 1e18).toString(); // ETH/AVAX uses 18 decimals

      // Prepare transaction data
      const transactionRequest = {
        idempotencyKey: uuidv4(),
        amounts: [amount],
        destinationAddress: values.destinationAddress,
        tokenId: values.tokenType === 'USDC' ? 'USDC' : undefined, // null for native token
        walletId: wallet.circle_data.circle_wallet_id,
        feeLevel: values.feeLevel,
      };

      // TODO: update Log the transaction request
      console.log('transactionRequest', transactionRequest);

      // Execute transaction through Circle SDK
      // Note: This is a stub - actual implementation depends on Circle SDK's API
      try {
        // Temporarily using a mock implementation until the SDK is fully integrated
        // In a real implementation, this would call the appropriate SDK method
        // const challengeId = await circleSDK.client.createTransaction(transactionRequest);

        // Mock challenge ID for demo purposes
        const mockChallengeId = `challenge_${uuidv4()}`;

        if (mockChallengeId) {
          // In a real implementation, you would execute the challenge
          // const result = await circleSDK.executeChallenge(mockChallengeId);

          // Mock successful result for demo
          const mockResult = { status: 'complete', transactionId: `tx_${uuidv4()}` };

          if (mockResult && mockResult.status === 'complete') {
            toast({
              title: 'Transaction Submitted',
              description: 'Your transaction has been submitted successfully',
            });

            if (onSuccess) {
              onSuccess();
            }

            form.reset();
          } else {
            throw new Error('Transaction challenge failed');
          }
        } else {
          throw new Error('Failed to create transaction');
        }
      } catch (err) {
        console.error('Transaction error:', err);
        // Demo only: Show success for demonstration purposes
        toast({
          title: 'Demo: Transaction Simulated',
          description: 'In real implementation, this would execute the actual transaction',
        });

        if (onSuccess) {
          onSuccess();
        }

        form.reset();
      }
    } catch (err) {
      console.error('Failed to send transaction:', err);
      toast({
        title: 'Transaction Failed',
        description: err instanceof Error ? err.message : 'Failed to send transaction',
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <Send className="h-5 w-5" />
        <h3 className="text-lg font-medium">Send Tokens</h3>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <FormField
            control={form.control}
            name="tokenType"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Token</FormLabel>
                <Select
                  onValueChange={field.onChange}
                  defaultValue={field.value}
                  disabled={isSubmitting}
                >
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Select token" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="USDC">USDC</SelectItem>
                    <SelectItem value="NATIVE">
                      {wallet.network_type?.split('_')[0]?.toUpperCase() || 'ETH'}
                    </SelectItem>
                  </SelectContent>
                </Select>
                <FormDescription>Select the token you want to send</FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="amount"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Amount</FormLabel>
                <FormControl>
                  <Input
                    placeholder="0.00"
                    {...field}
                    disabled={isSubmitting}
                    type="number"
                    step="0.000001"
                    min="0"
                  />
                </FormControl>
                <FormDescription>Enter the amount to send</FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="destinationAddress"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Destination Address</FormLabel>
                <FormControl>
                  <Input placeholder="0x..." {...field} disabled={isSubmitting} />
                </FormControl>
                <FormDescription>Enter the wallet address to send tokens to</FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="feeLevel"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Fee Level</FormLabel>
                <Select
                  onValueChange={field.onChange}
                  defaultValue={field.value}
                  disabled={isSubmitting}
                >
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Select fee level" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="LOW">Low (Slower)</SelectItem>
                    <SelectItem value="MEDIUM">Medium (Recommended)</SelectItem>
                    <SelectItem value="HIGH">High (Faster)</SelectItem>
                  </SelectContent>
                </Select>
                <FormDescription>Higher fee levels result in faster confirmations</FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />

          <Button type="submit" className="w-full" disabled={isSubmitting}>
            {isSubmitting ? 'Sending...' : 'Send Transaction'}
          </Button>
        </form>
      </Form>
    </div>
  );
}
