'use client';

import { useState, useEffect } from 'react';
import { ArrowUpRight, ArrowDownRight, ExternalLink, MoreHorizontal, Send } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { getWalletTransactionsAction } from '@/app/actions/transactions';
import { useToast } from '@/components/ui/use-toast';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { CreateTransactionDialog } from '@/components/transactions/create-transaction-dialog';
import { Transaction, WalletResponse } from '@/types/api';

// Mapping of blockchain identifiers to explorer URLs
const BLOCKCHAIN_EXPLORER_URLS: Record<string, string> = {
  'ETH-SEPOLIA': 'https://sepolia.etherscan.io/tx/',
  'MATIC-AMOY': 'https://amoy.polygonscan.com/tx/',
  'ARB-SEPOLIA': 'https://sepolia.arbiscan.io/tx/',
  'BASE-SEPOLIA': 'https://sepolia.basescan.org/tx/',
};

interface CircleWalletTransactionsProps {
  wallet: WalletResponse;
}

export function CircleWalletTransactions({ wallet }: CircleWalletTransactionsProps) {
  const { toast } = useToast();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isCreateTransactionOpen, setIsCreateTransactionOpen] = useState(false);

  const fetchTransactions = async () => {
    if (!wallet.id) {
      setError('Wallet ID is missing');
      setIsLoading(false);
      return;
    }

    try {
      setIsLoading(true);
      setError(null); // Reset error before fetching
      // Call the server action
      const result = await getWalletTransactionsAction(wallet.id);
      setTransactions(result);
    } catch (err) {
      console.error('Failed to fetch transactions via action:', err);
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch transactions';
      setError(errorMessage);
      toast({
        title: 'Error Loading Transactions',
        description: errorMessage,
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchTransactions();
  }, [wallet.id]);

  const getStatusColor = (status: Transaction['status']) => {
    switch (status) {
      case 'succeeded':
        return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-100';
      case 'failed':
        return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-100';
      case 'pending':
        return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-100';
      case 'processing':
        return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-100';
      default:
        return 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-100';
    }
  };

  const getTypeIcon = (type: Transaction['type'], isSender: boolean) => {
    switch (type) {
      case 'transfer':
        return isSender ? (
          <ArrowUpRight className="h-4 w-4 text-red-600" />
        ) : (
          <ArrowDownRight className="h-4 w-4 text-green-600" />
        );
      case 'deposit':
        return <ArrowDownRight className="h-4 w-4 text-green-600" />;
      default:
        return null;
    }
  };

  // Check if the wallet is sender or receiver
  const isSender = (transaction: Transaction) => {
    return transaction.sourceAddress?.toLowerCase() === wallet.wallet_address.toLowerCase();
  };

  // Get transaction explorer URL
  const getExplorerUrl = (transaction: Transaction) => {
    if (!transaction.txHash || !transaction.blockchain) return null;

    const explorerBaseUrl = BLOCKCHAIN_EXPLORER_URLS[transaction.blockchain];
    if (!explorerBaseUrl) return null;

    return `${explorerBaseUrl}${transaction.txHash}`;
  };

  const handleTransactionCreated = () => {
    // Refresh the transaction list
    fetchTransactions();
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-[300px] w-full" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-md bg-red-50 dark:bg-red-900 p-4 text-red-800 dark:text-red-100">
        <p>Error: {error}</p>
        <Button variant="outline" size="sm" onClick={fetchTransactions} className="mt-2">
          Try Again
        </Button>
      </div>
    );
  }

  return (
    <Card className="w-full">
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle>Transactions</CardTitle>
          <CardDescription>Manage your wallet transactions</CardDescription>
        </div>
        <Button onClick={() => setIsCreateTransactionOpen(true)} className="ml-auto">
          <Send className="mr-2 h-4 w-4" />
          Send
        </Button>
      </CardHeader>
      <CardContent>
        {transactions.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 border rounded-lg bg-white dark:bg-neutral-900">
            <p className="text-muted-foreground text-center">No transactions found.</p>
            <Button
              variant="outline"
              onClick={() => setIsCreateTransactionOpen(true)}
              className="mt-4"
            >
              Create Your First Transaction
            </Button>
          </div>
        ) : (
          <div className="relative w-full overflow-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Type</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Address</TableHead>
                  <TableHead className="w-[80px]">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {transactions.map((transaction) => {
                  const senderIsSelf = isSender(transaction);
                  const directionLabel = senderIsSelf ? 'Sent' : 'Received';
                  const directionAddress = senderIsSelf
                    ? transaction.destinationAddress
                    : transaction.sourceAddress;

                  return (
                    <TableRow key={transaction.id}>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          {getTypeIcon(transaction.type, senderIsSelf)}
                          <span className="capitalize">{directionLabel}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        {transaction.date
                          ? formatDistanceToNow(new Date(transaction.date), { addSuffix: true })
                          : 'Unknown date'}
                      </TableCell>
                      <TableCell className={senderIsSelf ? 'text-red-600' : 'text-green-600'}>
                        {senderIsSelf ? '-' : '+'}
                        {transaction.amount} {transaction.tokenSymbol}
                      </TableCell>
                      <TableCell>
                        <Badge className={getStatusColor(transaction.status)}>
                          {transaction.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="max-w-[120px] truncate">
                        {directionAddress ? directionAddress : 'N/A'}
                      </TableCell>
                      <TableCell>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" className="h-8 w-8 p-0">
                              <span className="sr-only">Open menu</span>
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            {transaction.txHash && transaction.blockchain && (
                              <DropdownMenuItem
                                onClick={() => {
                                  const url = getExplorerUrl(transaction);
                                  if (url) window.open(url, '_blank');
                                }}
                                disabled={!getExplorerUrl(transaction)}
                              >
                                <ExternalLink className="mr-2 h-4 w-4" />
                                View on Explorer
                              </DropdownMenuItem>
                            )}
                            <DropdownMenuItem
                              onClick={() => {
                                // For now, just show a toast that this is not implemented
                                toast({
                                  title: 'Feature Not Implemented',
                                  description: 'Transaction details view is not yet available',
                                });
                              }}
                            >
                              View Details
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>

      <CreateTransactionDialog
        open={isCreateTransactionOpen}
        onOpenChange={setIsCreateTransactionOpen}
        wallet={wallet}
        onTransactionComplete={handleTransactionCreated}
      />
    </Card>
  );
}
