'use client';

import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Loader2 } from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';
import { useCircleSDK } from '@/hooks/use-circle-sdk';
import { useToast } from '@/components/ui/use-toast';
import {
  validateAddress,
  estimateTransactionFee,
  createTransaction,
} from '@/app/api/transactions/create';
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
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { CircleTransactionFeeLevel, CircleEstimatedFee } from '@/types/api';
import { WalletResponse } from '@/types/api';

// Form validation schema
const formSchema = z.object({
  destinationAddress: z.string().min(1, { message: 'Destination address is required' }),
  amount: z
    .string()
    .min(1, { message: 'Amount is required' })
    .refine((val) => !isNaN(parseFloat(val)), { message: 'Amount must be a number' })
    .refine((val) => parseFloat(val) > 0, { message: 'Amount must be greater than 0' }),
  feeLevel: z.enum(['LOW', 'MEDIUM', 'HIGH'] as const),
  tokenId: z.string().optional(),
});

type FormValues = z.infer<typeof formSchema>;

interface CreateTransactionDialogProps {
  /**
   * Whether the dialog is open
   */
  open: boolean;

  /**
   * Callback when the open state changes
   */
  onOpenChange: (open: boolean) => void;

  /**
   * The wallet to use for the transaction
   */
  wallet: WalletResponse;

  /**
   * Callback when transaction is complete
   */
  onTransactionComplete?: () => void;
}

export function CreateTransactionDialog({
  open,
  onOpenChange,
  wallet,
  onTransactionComplete,
}: CreateTransactionDialogProps) {
  const { client } = useCircleSDK();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [isValidatingAddress, setIsValidatingAddress] = useState(false);
  const [isValidAddress, setIsValidAddress] = useState<boolean | null>(null);
  const [feeEstimates, setFeeEstimates] = useState<CircleEstimatedFee | null>(null);
  const [estimateLoading, setEstimateLoading] = useState(false);

  // Get the blockchain from wallet metadata
  const blockchain = wallet.circle_data
    ? getBlockchainFromChainId(wallet.circle_data.chain_id)
    : '';

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      destinationAddress: '',
      amount: '',
      feeLevel: 'MEDIUM', // Default fee level
      tokenId: '1', // Default to USDC for now
    },
  });

  // When the form values change, validate the address and estimate fees
  const watchDestination = form.watch('destinationAddress');
  const watchAmount = form.watch('amount');

  // Validate destination address when it changes
  useEffect(() => {
    const validateDestinationAddress = async () => {
      if (!watchDestination || watchDestination.length < 10) return;

      try {
        setIsValidatingAddress(true);
        // Use server action instead of direct API access
        const result = await validateAddress(watchDestination, blockchain);
        setIsValidAddress(result.isValid);

        if (!result.isValid) {
          form.setError('destinationAddress', {
            message: 'Invalid address for this blockchain',
          });
        } else {
          form.clearErrors('destinationAddress');
        }
      } catch (error) {
        console.error('Address validation failed:', error);
        setIsValidAddress(null);
      } finally {
        setIsValidatingAddress(false);
      }
    };

    if (blockchain) {
      validateDestinationAddress();
    }
  }, [watchDestination, blockchain, form]);

  // Estimate fees when amount changes
  useEffect(() => {
    const estimateFees = async () => {
      if (!watchAmount || isNaN(parseFloat(watchAmount)) || parseFloat(watchAmount) <= 0) return;
      if (!watchDestination || !isValidAddress) return;

      try {
        setEstimateLoading(true);
        // Use server action instead of direct API access
        const result = await estimateTransactionFee({
          wallet_id: wallet.id,
          destination_address: watchDestination,
          amount: watchAmount,
          blockchain,
          token_id: form.getValues('tokenId'),
        });

        setFeeEstimates(result);
      } catch (error) {
        console.error('Fee estimation failed:', error);
        setFeeEstimates(null);
      } finally {
        setEstimateLoading(false);
      }
    };

    if (isValidAddress && blockchain) {
      estimateFees();
    }
  }, [watchAmount, watchDestination, isValidAddress, blockchain, wallet.id, form]);

  const onSubmit = async (values: FormValues) => {
    if (!client) {
      toast({
        title: 'SDK Not Ready',
        description: 'Circle SDK is not initialized',
        variant: 'destructive',
      });
      return;
    }

    try {
      setIsCreating(true);

      // Create the transaction using server action
      const result = await createTransaction({
        wallet_id: wallet.id,
        destination_address: values.destinationAddress,
        amounts: [values.amount],
        fee_level: values.feeLevel as CircleTransactionFeeLevel,
        token_id: values.tokenId,
        ref_id: `tx-${uuidv4().slice(0, 8)}`,
      });

      if (!result.challenge_id) {
        throw new Error('No challenge ID returned');
      }

      // Execute the challenge with the Circle SDK
      await executeChallenge(result.challenge_id);

      toast({
        title: 'Transaction Created',
        description: 'Your transaction has been created successfully',
      });

      // Call the onComplete callback
      onTransactionComplete?.();

      // Close the dialog
      onOpenChange(false);

      // Reset the form
      form.reset();
    } catch (error) {
      console.error('Transaction creation failed:', error);
      toast({
        title: 'Transaction Failed',
        description: error instanceof Error ? error.message : 'Failed to create transaction',
        variant: 'destructive',
      });
    } finally {
      setIsCreating(false);
    }
  };

  // Execute a challenge using the Circle SDK
  const executeChallenge = async (challengeId: string) => {
    if (!client) {
      throw new Error('Circle SDK is not initialized');
    }

    return new Promise<void>((resolve, reject) => {
      setIsLoading(true);
      client.execute(challengeId, (error) => {
        setIsLoading(false);
        if (error) {
          console.error('Challenge execution failed:', error);
          reject(error);
        } else {
          resolve();
        }
      });
    });
  };

  // Helper function to get blockchain identifier from chain ID
  function getBlockchainFromChainId(chainId: number): string {
    switch (chainId) {
      case 11155111:
        return 'ETH-SEPOLIA';
      case 80002:
        return 'MATIC-AMOY';
      case 421614:
        return 'ARB-SEPOLIA';
      case 84532:
        return 'BASE-SEPOLIA';
      default:
        return `UNKNOWN-${chainId}`;
    }
  }

  // Format fee for display
  const formatFee = (fee: { amount: string; amountInUSD: string }) => {
    return `${fee.amount} (≈$${fee.amountInUSD})`;
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[550px]">
        <DialogHeader>
          <DialogTitle>Send Tokens</DialogTitle>
          <DialogDescription>
            Send tokens from your Circle wallet to another address
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-4 items-center gap-4">
                <FormField
                  control={form.control}
                  name="destinationAddress"
                  render={({ field }) => (
                    <FormItem className="col-span-4">
                      <FormLabel>Destination Address</FormLabel>
                      <FormControl>
                        <div className="relative">
                          <Input placeholder="0x..." {...field} disabled={isCreating} />
                          {isValidatingAddress && (
                            <div className="absolute right-2 top-2">
                              <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                            </div>
                          )}
                          {isValidAddress === true && !isValidatingAddress && (
                            <div className="absolute right-2 top-2 text-xs text-green-500">
                              Valid
                            </div>
                          )}
                          {isValidAddress === false && !isValidatingAddress && (
                            <div className="absolute right-2 top-2 text-xs text-red-500">
                              Invalid
                            </div>
                          )}
                        </div>
                      </FormControl>
                      <FormDescription>
                        The recipient&apos;s wallet address on {blockchain}
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="amount"
                  render={({ field }) => (
                    <FormItem className="col-span-4">
                      <FormLabel>Amount</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="0.00"
                          type="number"
                          step="0.000001"
                          min="0"
                          {...field}
                          disabled={isCreating}
                        />
                      </FormControl>
                      <FormDescription>Amount of USDC to send</FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="feeLevel"
                  render={({ field }) => (
                    <FormItem className="col-span-4">
                      <FormLabel>Fee Level</FormLabel>
                      <Select
                        onValueChange={field.onChange}
                        defaultValue={field.value}
                        disabled={isCreating || !feeEstimates}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select a fee level" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="LOW">
                            Low {feeEstimates ? `- ${formatFee(feeEstimates.low)}` : ''}
                          </SelectItem>
                          <SelectItem value="MEDIUM">
                            Medium {feeEstimates ? `- ${formatFee(feeEstimates.medium)}` : ''}
                          </SelectItem>
                          <SelectItem value="HIGH">
                            High {feeEstimates ? `- ${formatFee(feeEstimates.high)}` : ''}
                          </SelectItem>
                        </SelectContent>
                      </Select>
                      <FormDescription>
                        {estimateLoading ? (
                          <span className="flex items-center">
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            Estimating fees...
                          </span>
                        ) : (
                          'Select a fee level for your transaction'
                        )}
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </div>

            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={isLoading || isCreating}
                type="button"
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isLoading || isCreating || !isValidAddress}>
                {isLoading || isCreating ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Processing...
                  </>
                ) : (
                  'Send'
                )}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
