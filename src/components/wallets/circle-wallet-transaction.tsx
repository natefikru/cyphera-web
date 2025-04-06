'use client';

import { useState, useEffect, useRef } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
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
import { WalletResponse, CircleEstimatedFee, CircleTransaction } from '@/types/api';
import { CircleAPI } from '@/services/cyphera-api/circle';
import { v4 as uuidv4 } from 'uuid';
import { useCircleSDK } from '@/hooks/use-circle-sdk';
import {
  ArrowRightIcon,
  Loader2,
  AlertTriangle,
  ExternalLink,
  CheckCircle2,
  Clock,
  Ban,
  RefreshCw,
} from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Skeleton } from '@/components/ui/skeleton';
import {
  getBlockchainFromWalletId,
  getExplorerUrl,
  formatAddress,
  getBlockchainInfo,
} from '@/lib/circle-constants';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';

// Simple Progress component
const ProgressBar = ({ value = 0, className = '' }: { value?: number; className?: string }) => (
  <div className={`w-full bg-secondary h-1 rounded-full overflow-hidden ${className}`}>
    <div
      className="h-full bg-primary transition-all duration-500 ease-in-out rounded-full"
      style={{ width: `${Math.max(0, Math.min(100, value))}%` }}
    />
  </div>
);

// Form validation schema
const formSchema = z.object({
  amount: z
    .string()
    .min(1, 'Amount is required')
    .refine(
      (val) => {
        const num = parseFloat(val);
        return !isNaN(num) && num > 0;
      },
      { message: 'Amount must be a valid number greater than 0' }
    )
    .refine(
      (val) => {
        const decimals = val.includes('.') ? val.split('.')[1].length : 0;
        return decimals <= 6;
      },
      { message: 'Amount can have at most 6 decimal places' }
    ),
  destinationAddress: z
    .string()
    .min(1, 'Destination address is required')
    .regex(/^0x[a-fA-F0-9]{40}$/, 'Must be a valid Ethereum-compatible address'),
  feeLevel: z.enum(['LOW', 'MEDIUM', 'HIGH']),
  memo: z.string().max(140, 'Memo must be 140 characters or less').optional(),
  useMaxAmount: z.boolean().default(false),
});

type FormValues = z.infer<typeof formSchema>;

// Transaction status tracking
type TransactionStatus = 'pending' | 'processing' | 'confirmed' | 'failed' | 'complete' | null;

interface TransactionReceipt {
  transactionId: string;
  destinationAddress: string;
  amount: string;
  status: TransactionStatus;
  timestamp: string;
  txHash?: string;
  explorerUrl?: string;
}

interface CircleWalletTransactionProps {
  wallet: WalletResponse;
  onSuccess?: () => void;
}

/**
 * CircleWalletTransaction Component
 *
 * Allows users to send USDC from their Circle wallet to another address.
 * Features include fee selection, amount validation, and transaction status tracking.
 */
export function CircleWalletTransaction({ wallet, onSuccess }: CircleWalletTransactionProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isEstimatingFee, setIsEstimatingFee] = useState(false);
  const [feeEstimate, setFeeEstimate] = useState<CircleEstimatedFee | null>(null);
  const [isAddressValid, setIsAddressValid] = useState(false);
  const [isAddressValidating, setIsAddressValidating] = useState(false);
  const [transactionReceipt, setTransactionReceipt] = useState<TransactionReceipt | null>(null);
  const [isReceiptDialogOpen, setIsReceiptDialogOpen] = useState(false);
  const [walletBalance, setWalletBalance] = useState<string | null>(null);
  const [isLoadingBalance, setIsLoadingBalance] = useState(true);
  const [transactionProgress, setTransactionProgress] = useState(0);
  const { toast } = useToast();
  const { client, isAuthenticated } = useCircleSDK();
  const pollingRef = useRef<NodeJS.Timeout | null>(null);
  const lastTransactionIdRef = useRef<string | null>(null);

  // Setup form with validation
  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      amount: '',
      destinationAddress: '',
      feeLevel: 'MEDIUM',
      memo: '',
      useMaxAmount: false,
    },
  });

  // Get values from form to monitor changes
  const amount = form.watch('amount');
  const destinationAddress = form.watch('destinationAddress');
  const selectedFeeLevel = form.watch('feeLevel');
  const useMaxAmount = form.watch('useMaxAmount');

  // Clear polling interval on unmount
  useEffect(() => {
    return () => {
      if (pollingRef.current) {
        clearInterval(pollingRef.current);
      }
    };
  }, []);

  // Fetch wallet balance
  useEffect(() => {
    const fetchWalletBalance = async () => {
      if (!wallet.circle_data?.circle_wallet_id) return;

      try {
        setIsLoadingBalance(true);
        const circleApi = new CircleAPI();
        const balancesResponse = await circleApi.getWalletBalance(
          wallet.circle_data.circle_wallet_id,
          { includeAll: false }
        );

        const usdcBalance = balancesResponse.data.balances.find(
          (balance: any) => balance.token?.symbol.toLowerCase() === 'usdc'
        );

        if (usdcBalance) {
          // Format USDC balance with 6 decimal places
          const balanceInUsdc = (parseInt(usdcBalance.amount) / 1000000).toFixed(6);
          setWalletBalance(balanceInUsdc);

          // If useMaxAmount is true, set the amount to the balance
          if (useMaxAmount) {
            form.setValue('amount', balanceInUsdc);
          }
        } else {
          setWalletBalance('0');
        }
      } catch (error) {
        console.error('Error fetching wallet balance:', error);
        setWalletBalance(null);
      } finally {
        setIsLoadingBalance(false);
      }
    };

    fetchWalletBalance();
  }, [wallet.circle_data?.circle_wallet_id, useMaxAmount, form]);

  // Effect for using max amount
  useEffect(() => {
    if (useMaxAmount && walletBalance) {
      form.setValue('amount', walletBalance);
    }
  }, [useMaxAmount, walletBalance, form]);

  // Validate address when it changes
  useEffect(() => {
    const validateAddressDebounced = setTimeout(async () => {
      if (!destinationAddress || !/^0x[a-fA-F0-9]{40}$/.test(destinationAddress)) {
        setIsAddressValid(false);
        return;
      }

      try {
        setIsAddressValidating(true);
        const circleApi = new CircleAPI();
        const blockchain = getBlockchainFromWalletId(wallet.circle_data?.circle_wallet_id || '');

        if (!blockchain) {
          setIsAddressValid(false);
          return;
        }

        const response = await circleApi.validateAddress(destinationAddress, blockchain);

        setIsAddressValid(response.isValid);

        if (!response.isValid) {
          form.setError('destinationAddress', {
            type: 'manual',
            message: 'Invalid address for this blockchain',
          });
        } else {
          form.clearErrors('destinationAddress');
        }
      } catch (error) {
        console.error('Address validation error:', error);
        // Continue with client-side validation only
        setIsAddressValid(true); // Assume valid if API fails
      } finally {
        setIsAddressValidating(false);
      }
    }, 500);

    return () => clearTimeout(validateAddressDebounced);
  }, [destinationAddress, wallet.circle_data?.circle_wallet_id, form]);

  // Estimate fee when amount and destination address are valid
  useEffect(() => {
    const estimateFeeDebounced = setTimeout(async () => {
      if (
        !amount ||
        isNaN(parseFloat(amount)) ||
        parseFloat(amount) <= 0 ||
        !destinationAddress ||
        !isAddressValid ||
        !wallet.circle_data?.circle_wallet_id
      ) {
        setFeeEstimate(null);
        return;
      }

      try {
        setIsEstimatingFee(true);
        const circleApi = new CircleAPI();

        // Extract blockchain from wallet ID
        const blockchain = getBlockchainFromWalletId(wallet.circle_data.circle_wallet_id);

        // Convert amount to USDC smallest unit (6 decimals)
        const amountInSmallestUnit = Math.floor(parseFloat(amount) * 1000000).toString();

        const feeEstimate = await circleApi.estimateFee({
          wallet_id: wallet.circle_data.circle_wallet_id,
          destination_address: destinationAddress,
          token_id: 'USDC',
          amount: amountInSmallestUnit,
          blockchain,
        });

        setFeeEstimate(feeEstimate);
      } catch (error) {
        console.error('Error estimating fee:', error);
        setFeeEstimate(null);
        toast({
          title: 'Fee Estimation Failed',
          description: 'Could not estimate transaction fee. Please try again.',
          variant: 'destructive',
        });
      } finally {
        setIsEstimatingFee(false);
      }
    }, 800);

    return () => clearTimeout(estimateFeeDebounced);
  }, [amount, destinationAddress, isAddressValid, wallet.circle_data?.circle_wallet_id, toast]);

  // Poll for transaction status updates
  const pollTransactionStatus = async (transactionId: string) => {
    if (!transactionId) return;

    lastTransactionIdRef.current = transactionId;

    // Clear any existing polling interval
    if (pollingRef.current) {
      clearInterval(pollingRef.current);
    }

    // Set initial progress
    setTransactionProgress(10);

    const poll = setInterval(async () => {
      try {
        const circleApi = new CircleAPI();
        const txResponse = await circleApi.getTransaction(transactionId);
        const transaction = txResponse.data.transaction;

        // Update transaction progress based on state
        switch (transaction.state) {
          case 'PENDING':
            setTransactionProgress(30);
            updateTransactionReceipt(transaction, 'pending');
            break;
          case 'PROCESSING':
            setTransactionProgress(60);
            updateTransactionReceipt(transaction, 'processing');
            break;
          case 'CONFIRMED':
            setTransactionProgress(80);
            updateTransactionReceipt(transaction, 'confirmed');
            break;
          case 'COMPLETE':
            setTransactionProgress(100);
            updateTransactionReceipt(transaction, 'complete');

            // Stop polling once complete
            clearInterval(poll);
            pollingRef.current = null;
            break;
          case 'FAILED':
            setTransactionProgress(100);
            updateTransactionReceipt(transaction, 'failed');

            // Show error message
            setErrorMessage(transaction.errorReason || 'Transaction failed');

            // Stop polling on failure
            clearInterval(poll);
            pollingRef.current = null;
            break;
          default:
            break;
        }
      } catch (error) {
        console.error('Error polling transaction status:', error);
        // Don't stop polling on error, just try again
      }
    }, 3000); // Poll every 3 seconds

    pollingRef.current = poll;
  };

  // Update transaction receipt with latest status
  const updateTransactionReceipt = (transaction: CircleTransaction, status: TransactionStatus) => {
    if (!transaction) return;

    const blockchainId = getBlockchainFromWalletId(transaction.walletId);
    const explorerUrl = transaction.txHash
      ? getExplorerUrl(blockchainId, transaction.txHash)
      : undefined;

    const amount =
      transaction.amounts && transaction.amounts.length > 0
        ? (parseInt(transaction.amounts[0]) / 1000000).toFixed(6)
        : '0';

    setTransactionReceipt({
      transactionId: transaction.id,
      destinationAddress: transaction.destinationAddress || '',
      amount,
      status,
      timestamp: transaction.createDate,
      txHash: transaction.txHash,
      explorerUrl,
    });
  };

  const onSubmit = async (values: FormValues) => {
    if (!wallet.circle_data?.circle_wallet_id) {
      toast({
        title: 'Invalid Wallet',
        description: 'This is not a Circle wallet or wallet data is missing',
        variant: 'destructive',
      });
      return;
    }

    if (!client) {
      toast({
        title: 'SDK Not Ready',
        description: 'Circle SDK is not initialized',
        variant: 'destructive',
      });
      return;
    }

    if (!isAuthenticated) {
      toast({
        title: 'Not Authenticated',
        description: 'Please ensure your Circle user is initialized',
        variant: 'destructive',
      });
      return;
    }

    if (!isAddressValid) {
      toast({
        title: 'Invalid Address',
        description: 'The destination address is not valid for this blockchain',
        variant: 'destructive',
      });
      return;
    }

    // Validate amount against balance
    if (walletBalance && parseFloat(values.amount) > parseFloat(walletBalance)) {
      toast({
        title: 'Insufficient Balance',
        description: `You don't have enough USDC. Maximum available: ${walletBalance} USDC`,
        variant: 'destructive',
      });
      return;
    }

    try {
      setIsSubmitting(true);
      setErrorMessage(null);
      setTransactionProgress(5);
      const circleApi = new CircleAPI();

      // Generate a unique idempotency key
      const idempotencyKey = uuidv4();

      // Convert amount to USDC smallest unit (6 decimals)
      const amountInSmallestUnit = Math.floor(parseFloat(values.amount) * 1000000).toString();

      // Build transaction parameters
      const transactionParams = {
        idempotency_key: idempotencyKey,
        wallet_id: wallet.circle_data.circle_wallet_id,
        amounts: [amountInSmallestUnit],
        destination_address: values.destinationAddress,
        token_id: 'USDC' as const, // Using USDC as the default token
        fee_level: values.feeLevel,
      };

      // Add memo if provided (as ref_id)
      const paramsWithOptionalMemo = values.memo
        ? { ...transactionParams, ref_id: values.memo }
        : transactionParams;

      // Create the transaction
      const transactionResponse = await circleApi.createTransaction(paramsWithOptionalMemo);

      if (!transactionResponse || !transactionResponse.challenge_id) {
        throw new Error('Failed to create transaction challenge');
      }

      // Execute the challenge with the Circle SDK
      try {
        await new Promise<void>((resolve, reject) => {
          client.execute(transactionResponse.challenge_id, (error) => {
            if (error) {
              console.error('Transaction execution failed:', error);
              // Check if user canceled the PIN entry
              if (error.message?.includes('user canceled')) {
                reject(new Error('Transaction was canceled by user'));
              } else {
                reject(error);
              }
            } else {
              // Challenge completed successfully
              resolve();
            }
          });
        });

        // Start polling for transaction status and show the receipt dialog
        // The transactionId should be returned from the backend but may not be immediately available
        // We'll start polling after a short delay
        setTimeout(() => {
          // Try to fetch the latest transaction for this wallet
          fetchLatestTransaction();
          // Show the receipt dialog
          setIsReceiptDialogOpen(true);
        }, 2000);

        // Transaction initiated successfully
        toast({
          title: 'Transaction Initiated',
          description: `Your transaction for ${values.amount} USDC has been initiated successfully`,
        });

        // Reset form
        form.reset();
        setFeeEstimate(null);

        // Call success callback
        onSuccess?.();
      } catch (error) {
        // Handle PIN entry cancellation or other challenge execution errors
        if (error instanceof Error && error.message.includes('canceled')) {
          toast({
            title: 'Transaction Canceled',
            description: 'You canceled the transaction PIN entry',
            variant: 'default',
          });
        } else {
          throw error; // Re-throw for general error handling
        }
      }
    } catch (error) {
      console.error('Error creating transaction:', error);
      const errorMsg = error instanceof Error ? error.message : 'Failed to create transaction';
      setErrorMessage(errorMsg);

      toast({
        title: 'Transaction Failed',
        description: errorMsg,
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Fetch the latest transaction for the wallet
  const fetchLatestTransaction = async () => {
    if (!wallet.circle_data?.circle_wallet_id) return;

    try {
      const circleApi = new CircleAPI();
      const response = await circleApi.listTransactions({
        walletIds: wallet.circle_data.circle_wallet_id,
        pageSize: 1,
      });

      if (response && response.data && response.data.transactions.length > 0) {
        const latestTx = response.data.transactions[0];
        // Start polling with this transaction ID
        pollTransactionStatus(latestTx.id);
      }
    } catch (error) {
      console.error('Error fetching latest transaction:', error);
    }
  };

  // Get the fee amount for the selected fee level
  const getSelectedFeeAmount = () => {
    if (!feeEstimate) return null;

    switch (selectedFeeLevel) {
      case 'LOW':
        return feeEstimate.low.amountInUSD;
      case 'MEDIUM':
        return feeEstimate.medium.amountInUSD;
      case 'HIGH':
        return feeEstimate.high.amountInUSD;
      default:
        return feeEstimate.medium.amountInUSD;
    }
  };

  // Format transaction status display
  const formatTransactionStatus = (status: TransactionStatus) => {
    if (!status) return null;

    switch (status) {
      case 'pending':
        return (
          <Badge variant="outline" className="bg-yellow-50 text-yellow-700 border-yellow-200">
            <Clock className="h-3 w-3 mr-1" /> Pending
          </Badge>
        );
      case 'processing':
        return (
          <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
            <Loader2 className="h-3 w-3 mr-1 animate-spin" /> Processing
          </Badge>
        );
      case 'confirmed':
        return (
          <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
            <CheckCircle2 className="h-3 w-3 mr-1" /> Confirmed
          </Badge>
        );
      case 'complete':
        return (
          <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
            <CheckCircle2 className="h-3 w-3 mr-1" /> Complete
          </Badge>
        );
      case 'failed':
        return (
          <Badge variant="destructive">
            <Ban className="h-3 w-3 mr-1" /> Failed
          </Badge>
        );
      default:
        return null;
    }
  };

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Send USDC</CardTitle>
          <CardDescription>Transfer USDC to another wallet address</CardDescription>
        </CardHeader>
        <CardContent>
          {errorMessage && (
            <Alert variant="destructive" className="mb-4">
              <AlertTriangle className="h-4 w-4" />
              <AlertTitle>Error</AlertTitle>
              <AlertDescription>{errorMessage}</AlertDescription>
            </Alert>
          )}

          {/* Wallet Balance Display */}
          <div className="mb-4 p-3 bg-muted/30 border rounded-md">
            <div className="flex justify-between items-center">
              <span className="text-sm text-muted-foreground">Available Balance:</span>
              {isLoadingBalance ? (
                <Skeleton className="h-5 w-24" />
              ) : (
                <span className="font-semibold">{walletBalance || '0'} USDC</span>
              )}
            </div>
          </div>

          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="amount"
                render={({ field }) => (
                  <FormItem>
                    <div className="flex justify-between items-center">
                      <FormLabel>Amount (USDC)</FormLabel>
                      <div className="flex items-center space-x-1">
                        <Switch
                          id="useMax"
                          checked={useMaxAmount}
                          onCheckedChange={(checked) => {
                            form.setValue('useMaxAmount', checked);
                            if (checked && walletBalance) {
                              form.setValue('amount', walletBalance);
                            }
                          }}
                          disabled={!walletBalance || parseFloat(walletBalance) <= 0}
                        />
                        <Label htmlFor="useMax" className="text-xs">
                          Use Max
                        </Label>
                      </div>
                    </div>
                    <FormControl>
                      <Input
                        placeholder="0.00"
                        type="text"
                        {...field}
                        disabled={useMaxAmount}
                        className={useMaxAmount ? 'opacity-70' : ''}
                      />
                    </FormControl>
                    <FormDescription>
                      Enter the amount of USDC to send (up to 6 decimal places)
                    </FormDescription>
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
                      <div className="relative">
                        <Input placeholder="0x..." {...field} />
                        {isAddressValidating && (
                          <div className="absolute right-3 top-3">
                            <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                          </div>
                        )}
                        {isAddressValid && destinationAddress && !isAddressValidating && (
                          <div className="absolute right-3 top-3">
                            <CheckCircle2 className="h-4 w-4 text-green-500" />
                          </div>
                        )}
                      </div>
                    </FormControl>
                    <FormDescription>Enter the recipient&apos;s wallet address</FormDescription>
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
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select fee level" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <TooltipProvider>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <SelectItem value="LOW" className="flex items-center justify-between">
                                <span>Low</span>
                                <span className="text-xs text-muted-foreground">
                                  {feeEstimate ? `$${feeEstimate.low.amountInUSD}` : 'Slower'}
                                </span>
                              </SelectItem>
                            </TooltipTrigger>
                            <TooltipContent side="right">
                              <p className="text-xs w-[180px]">
                                Lowest fee priority. May take longer to process.
                              </p>
                            </TooltipContent>
                          </Tooltip>
                        </TooltipProvider>

                        <TooltipProvider>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <SelectItem
                                value="MEDIUM"
                                className="flex items-center justify-between"
                              >
                                <span>Medium</span>
                                <span className="text-xs text-muted-foreground">
                                  {feeEstimate
                                    ? `$${feeEstimate.medium.amountInUSD}`
                                    : 'Recommended'}
                                </span>
                              </SelectItem>
                            </TooltipTrigger>
                            <TooltipContent side="right">
                              <p className="text-xs w-[180px]">
                                Standard fee priority with balanced speed and cost.
                              </p>
                            </TooltipContent>
                          </Tooltip>
                        </TooltipProvider>

                        <TooltipProvider>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <SelectItem
                                value="HIGH"
                                className="flex items-center justify-between"
                              >
                                <span>High</span>
                                <span className="text-xs text-muted-foreground">
                                  {feeEstimate ? `$${feeEstimate.high.amountInUSD}` : 'Faster'}
                                </span>
                              </SelectItem>
                            </TooltipTrigger>
                            <TooltipContent side="right">
                              <p className="text-xs w-[180px]">
                                Highest fee priority for faster processing. Best for urgent
                                transactions.
                              </p>
                            </TooltipContent>
                          </Tooltip>
                        </TooltipProvider>
                      </SelectContent>
                    </Select>
                    <FormDescription>
                      Higher fees may result in faster transaction processing
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="memo"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Memo (Optional)</FormLabel>
                    <FormControl>
                      <Input placeholder="Add a note for this transaction" {...field} />
                    </FormControl>
                    <FormDescription>
                      Add an optional note for your reference (max 140 characters)
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Fee Estimation */}
              <div className="border rounded-md p-3 bg-muted/20">
                <p className="text-sm font-medium mb-2">Transaction Fee</p>
                {isEstimatingFee ? (
                  <Skeleton className="h-5 w-24" />
                ) : feeEstimate ? (
                  <div className="space-y-1 text-sm">
                    <p className="flex justify-between">
                      <span className="text-muted-foreground">
                        Selected Fee ({selectedFeeLevel}):
                      </span>
                      <span className="font-medium">${getSelectedFeeAmount()}</span>
                    </p>
                    <div className="flex justify-between">
                      <span className="text-xs text-muted-foreground">Network:</span>
                      <span className="text-xs font-medium">
                        {getBlockchainInfo(
                          getBlockchainFromWalletId(wallet.circle_data?.circle_wallet_id || '')
                        )?.name || 'Unknown'}
                      </span>
                    </div>
                    <div className="text-xs text-muted-foreground mt-1 pt-1 border-t">
                      <p>Transaction fees are paid by Circle via gas station technology.</p>
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-muted-foreground">
                    Enter a valid amount and destination address to see fee estimates.
                  </p>
                )}
              </div>

              <Button
                type="submit"
                disabled={isSubmitting || !isAddressValid || isEstimatingFee}
                className="gap-2 w-full"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Processing...
                  </>
                ) : (
                  <>
                    Send USDC <ArrowRightIcon className="ml-1 h-4 w-4" />
                  </>
                )}
              </Button>
            </form>
          </Form>
        </CardContent>
      </Card>

      {/* Transaction Receipt Dialog */}
      <Dialog open={isReceiptDialogOpen} onOpenChange={setIsReceiptDialogOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Transaction Details</DialogTitle>
            <DialogDescription>
              Your transaction has been submitted to the network
            </DialogDescription>
          </DialogHeader>

          {transactionReceipt && (
            <div className="space-y-4 py-4">
              {/* Transaction Progress */}
              <div className="space-y-2">
                <div className="flex justify-between items-center text-sm">
                  <span className="text-muted-foreground">Status:</span>
                  {formatTransactionStatus(transactionReceipt.status)}
                </div>
                <ProgressBar value={transactionProgress} />
              </div>

              <div className="space-y-3 rounded-md border p-3">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">Amount:</span>
                  <span className="font-medium">{transactionReceipt.amount} USDC</span>
                </div>

                <div className="flex justify-between items-start">
                  <span className="text-sm text-muted-foreground">To:</span>
                  <span className="font-mono text-sm text-right">
                    {formatAddress(transactionReceipt.destinationAddress, 8, 6)}
                  </span>
                </div>

                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">Date:</span>
                  <span className="text-sm">
                    {new Date(transactionReceipt.timestamp).toLocaleString()}
                  </span>
                </div>

                {transactionReceipt.txHash && (
                  <div className="flex justify-between items-center pt-2 border-t">
                    <span className="text-sm text-muted-foreground">Transaction Hash:</span>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-6 p-0"
                      onClick={() => {
                        if (transactionReceipt.explorerUrl) {
                          window.open(transactionReceipt.explorerUrl, '_blank');
                        }
                      }}
                    >
                      <span className="font-mono text-xs mr-1">
                        {formatAddress(transactionReceipt.txHash, 6, 4)}
                      </span>
                      <ExternalLink className="h-3 w-3" />
                    </Button>
                  </div>
                )}

                <div className="flex justify-between items-center pt-2 border-t">
                  <span className="text-sm text-muted-foreground">Transaction ID:</span>
                  <span className="font-mono text-xs">
                    {formatAddress(transactionReceipt.transactionId, 6, 4)}
                  </span>
                </div>
              </div>
            </div>
          )}

          <DialogFooter className="flex gap-2">
            {transactionReceipt?.status !== 'complete' &&
              transactionReceipt?.status !== 'failed' && (
                <Button
                  variant="outline"
                  className="flex-1 gap-2"
                  onClick={() => fetchLatestTransaction()}
                >
                  <RefreshCw className="h-4 w-4" />
                  Refresh
                </Button>
              )}
            <Button className="flex-1" onClick={() => setIsReceiptDialogOpen(false)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
