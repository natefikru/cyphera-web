'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { CircleAPI } from '@/services/cyphera-api/circle';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { RefreshCw, ArrowDownLeft, ArrowUpRight, ExternalLink, AlertTriangle } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { WalletResponse } from '@/types/api';
import { formatDistanceToNow } from 'date-fns';
import { useToast } from '@/components/ui/use-toast';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
  getBlockchainFromWalletId,
  getExplorerUrl,
  formatAddress as formatWalletAddress,
} from '@/lib/circle-constants';

// Define the pagination components inline since we can't find the module
const Pagination = ({ className, children }: { className?: string; children: React.ReactNode }) => (
  <div className={`flex items-center justify-center ${className || ''}`}>{children}</div>
);

const PaginationContent = ({ children }: { children: React.ReactNode }) => (
  <div className="flex items-center gap-1">{children}</div>
);

const PaginationItem = ({ children }: { children: React.ReactNode }) => <div>{children}</div>;

const PaginationLink = ({
  onClick,
  disabled,
  className,
  isActive,
  children,
}: {
  onClick?: () => void;
  disabled?: boolean;
  className?: string;
  isActive?: boolean;
  children: React.ReactNode;
}) => (
  <button
    onClick={onClick}
    disabled={disabled}
    className={`px-3 py-1 rounded text-sm ${isActive ? 'bg-primary text-primary-foreground' : 'hover:bg-muted'} ${className || ''} ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
  >
    {children}
  </button>
);

const PaginationEllipsis = () => <span className="px-2 text-muted-foreground">...</span>;

// Interfaces
interface CircleWalletHistoryProps {
  wallet: WalletResponse;
  onRefresh?: () => void;
}

interface Transaction {
  id: string;
  type: 'TRANSFER' | 'FEE' | 'MINT' | 'BURN';
  status: 'PENDING' | 'CONFIRMED' | 'FAILED' | 'PROCESSING';
  sourceAddress: string;
  destinationAddress: string;
  amount: string;
  denomination: string;
  timestamp: string;
  blockchainTxHash?: string;
  explorerUrl?: string;
  isIncoming: boolean;
}

// API Response type
interface TransactionResponse {
  transactions: Array<{
    id: string;
    transaction_type: Transaction['type'];
    status: Transaction['status'];
    source_address?: string;
    destination_address?: string;
    amounts?: string[];
    token_id?: string;
    created_at: string;
    blockchain_tx_hash?: string;
  }>;
  total?: number;
}

// Transaction status type for filtering
type TransactionStatusFilter = 'ALL' | 'PENDING' | 'CONFIRMED' | 'FAILED' | 'PROCESSING';

// Transaction type for filtering
type TransactionTypeFilter = 'ALL' | 'INCOMING' | 'OUTGOING';

// Main component
export function CircleWalletHistory({ wallet, onRefresh }: CircleWalletHistoryProps) {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [statusFilter, setStatusFilter] = useState<TransactionStatusFilter>('ALL');
  const [typeFilter, setTypeFilter] = useState<TransactionTypeFilter>('ALL');
  const { toast } = useToast();

  const itemsPerPage = 10;

  // Fetch transactions from API
  const fetchTransactions = async (page: number = 1) => {
    if (!wallet?.circle_data?.circle_wallet_id) {
      setError('No Circle wallet ID found');
      setIsLoading(false);
      return;
    }

    try {
      setIsLoading(true);
      setError(null);

      const circleApi = new CircleAPI();
      const response = (await circleApi.listTransactions({
        walletIds: wallet.circle_data.circle_wallet_id,
        pageSize: itemsPerPage,
        pageAfter: page > 1 ? page.toString() : undefined,
      })) as unknown as TransactionResponse;

      // Calculate the total number of pages
      const total = response.total || 0;
      setTotalPages(Math.ceil(total / itemsPerPage) || 1);

      // Format transactions for display
      const formattedTransactions: Transaction[] = response.transactions.map((tx) => {
        // Determine if this is an incoming transaction
        const walletAddress = wallet.wallet_address;
        const isIncoming = tx.destination_address === walletAddress;

        // Extract blockchain from wallet ID for explorer URL
        const blockchain = getBlockchainFromWalletId(wallet.circle_data?.circle_wallet_id || '');
        const explorerUrl = tx.blockchain_tx_hash
          ? getExplorerUrl(blockchain, tx.blockchain_tx_hash)
          : '';

        // Format the amount value (USDC with 6 decimals)
        const rawAmount = tx.amounts && tx.amounts.length > 0 ? tx.amounts[0] : '0';
        const formattedAmount = (parseInt(rawAmount) / 1000000).toFixed(6);

        return {
          id: tx.id,
          type: tx.transaction_type,
          status: tx.status,
          sourceAddress: tx.source_address || '',
          destinationAddress: tx.destination_address || '',
          amount: formattedAmount,
          denomination: tx.token_id || 'USDC',
          timestamp: tx.created_at,
          blockchainTxHash: tx.blockchain_tx_hash,
          explorerUrl,
          isIncoming,
        };
      });

      setTransactions(formattedTransactions);
    } catch (error) {
      console.error('Error fetching transactions:', error);
      setError('Failed to fetch transaction history');
      toast({
        title: 'Error',
        description: 'Failed to fetch transaction history',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  // Load transactions on component mount or when wallet changes
  useEffect(() => {
    fetchTransactions(currentPage);
  }, [wallet, currentPage]);

  // Refresh transactions
  const handleRefresh = () => {
    setIsRefreshing(true);
    fetchTransactions(currentPage);
    onRefresh?.();
  };

  // Handle page navigation
  const goToPage = (page: number) => {
    if (page < 1 || page > totalPages) return;
    setCurrentPage(page);
  };

  // Get filtered transactions based on status and type filters
  const getFilteredTransactions = () => {
    return transactions.filter((tx) => {
      // Filter by status
      const statusMatch = statusFilter === 'ALL' || tx.status === statusFilter;

      // Filter by type (incoming/outgoing)
      let typeMatch = true;
      if (typeFilter === 'INCOMING') typeMatch = tx.isIncoming;
      if (typeFilter === 'OUTGOING') typeMatch = !tx.isIncoming;

      return statusMatch && typeMatch;
    });
  };

  // Format address for display
  const formatAddress = (address: string) => {
    return formatWalletAddress(address);
  };

  // Get status badge color based on transaction status
  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'CONFIRMED':
        return (
          <Badge className="bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-300">
            {status}
          </Badge>
        );
      case 'PENDING':
      case 'PROCESSING':
        return (
          <Badge variant="outline" className="bg-yellow-100 text-yellow-800">
            {status}
          </Badge>
        );
      case 'FAILED':
        return <Badge variant="destructive">{status}</Badge>;
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  // Get transaction type icon
  const getTransactionTypeIcon = (transaction: Transaction) => {
    if (transaction.isIncoming) {
      return <ArrowDownLeft className="h-4 w-4 text-green-500" />;
    }
    return <ArrowUpRight className="h-4 w-4 text-blue-500" />;
  };

  // Render transaction table
  const renderTransactionTable = () => {
    const filteredTransactions = getFilteredTransactions();

    if (filteredTransactions.length === 0) {
      return (
        <div className="text-center py-8 text-muted-foreground">
          {isLoading ? (
            <div className="space-y-2">
              <Skeleton className="h-8 w-full" />
              <Skeleton className="h-8 w-full" />
              <Skeleton className="h-8 w-full" />
            </div>
          ) : statusFilter !== 'ALL' || typeFilter !== 'ALL' ? (
            <p>No transactions match the selected filters</p>
          ) : (
            <p>No transactions found for this wallet</p>
          )}
        </div>
      );
    }

    return (
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Type</TableHead>
            <TableHead>Time</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Amount</TableHead>
            <TableHead className="hidden md:table-cell">Address</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {filteredTransactions.map((tx) => (
            <TableRow key={tx.id}>
              <TableCell>
                <div className="flex items-center gap-2">
                  {getTransactionTypeIcon(tx)}
                  <span>{tx.isIncoming ? 'Receive' : 'Send'}</span>
                </div>
              </TableCell>
              <TableCell className="whitespace-nowrap">
                {tx.timestamp
                  ? formatDistanceToNow(new Date(tx.timestamp), { addSuffix: true })
                  : 'Unknown'}
              </TableCell>
              <TableCell>{getStatusBadge(tx.status)}</TableCell>
              <TableCell className="font-medium">
                <span className={tx.isIncoming ? 'text-green-600' : 'text-blue-600'}>
                  {tx.isIncoming ? '+' : '-'} {tx.amount} {tx.denomination}
                </span>
              </TableCell>
              <TableCell className="hidden md:table-cell">
                {tx.isIncoming
                  ? formatAddress(tx.sourceAddress)
                  : formatAddress(tx.destinationAddress)}
              </TableCell>
              <TableCell className="text-right">
                {tx.explorerUrl && (
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => window.open(tx.explorerUrl, '_blank')}
                    title="View on Explorer"
                  >
                    <ExternalLink className="h-4 w-4" />
                  </Button>
                )}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    );
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <div>
          <CardTitle className="text-lg">Transaction History</CardTitle>
          <CardDescription>View your recent wallet transactions</CardDescription>
        </div>
        <Button
          variant="outline"
          size="sm"
          className="h-8 gap-1"
          onClick={handleRefresh}
          disabled={isLoading || isRefreshing}
        >
          <RefreshCw className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
          {isRefreshing ? 'Refreshing...' : 'Refresh'}
        </Button>
      </CardHeader>

      <CardContent>
        {error && (
          <Alert variant="destructive" className="mb-4">
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-2 mb-4">
          <div className="flex-1">
            <Select
              value={typeFilter}
              onValueChange={(value) => setTypeFilter(value as TransactionTypeFilter)}
            >
              <SelectTrigger className="w-full h-8">
                <SelectValue placeholder="Filter by type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Transactions</SelectItem>
                <SelectItem value="INCOMING">Incoming</SelectItem>
                <SelectItem value="OUTGOING">Outgoing</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex-1">
            <Select
              value={statusFilter}
              onValueChange={(value) => setStatusFilter(value as TransactionStatusFilter)}
            >
              <SelectTrigger className="w-full h-8">
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Statuses</SelectItem>
                <SelectItem value="PENDING">Pending</SelectItem>
                <SelectItem value="PROCESSING">Processing</SelectItem>
                <SelectItem value="CONFIRMED">Confirmed</SelectItem>
                <SelectItem value="FAILED">Failed</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Transaction Table */}
        <div className="rounded-md border">{renderTransactionTable()}</div>

        {/* Pagination */}
        {totalPages > 1 && (
          <Pagination className="mt-4">
            <PaginationContent>
              <PaginationItem>
                <PaginationLink
                  onClick={() => goToPage(currentPage - 1)}
                  disabled={currentPage === 1}
                  className={currentPage === 1 ? 'pointer-events-none opacity-50' : ''}
                >
                  Previous
                </PaginationLink>
              </PaginationItem>

              {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                // Show first page, last page, current page, and pages around current page
                let pageToShow: number | null = null;

                if (i === 0)
                  pageToShow = 1; // First button shows page 1
                else if (i === 4 || i === totalPages - 1)
                  pageToShow = totalPages; // Last button shows last page
                else if (totalPages <= 5)
                  pageToShow = i + 1; // Show all pages if 5 or fewer
                else {
                  // For more than 5 pages, show pages around current page
                  if (currentPage <= 3) {
                    // Near start
                    pageToShow = i + 1;
                  } else if (currentPage >= totalPages - 2) {
                    // Near end
                    pageToShow = totalPages - 4 + i;
                  } else {
                    // Middle
                    pageToShow = currentPage - 1 + i;
                  }
                }

                // Show ellipsis for gaps
                if (i === 1 && currentPage > 3 && totalPages > 5) {
                  return (
                    <PaginationItem key="ellipsis-start">
                      <PaginationEllipsis />
                    </PaginationItem>
                  );
                }

                if (i === 3 && currentPage < totalPages - 2 && totalPages > 5) {
                  return (
                    <PaginationItem key="ellipsis-end">
                      <PaginationEllipsis />
                    </PaginationItem>
                  );
                }

                if (pageToShow !== null) {
                  return (
                    <PaginationItem key={pageToShow}>
                      <PaginationLink
                        onClick={() => goToPage(pageToShow!)}
                        isActive={currentPage === pageToShow}
                      >
                        {pageToShow}
                      </PaginationLink>
                    </PaginationItem>
                  );
                }

                return null;
              }).filter(Boolean)}

              <PaginationItem>
                <PaginationLink
                  onClick={() => goToPage(currentPage + 1)}
                  disabled={currentPage === totalPages}
                  className={currentPage === totalPages ? 'pointer-events-none opacity-50' : ''}
                >
                  Next
                </PaginationLink>
              </PaginationItem>
            </PaginationContent>
          </Pagination>
        )}
      </CardContent>
    </Card>
  );
}
