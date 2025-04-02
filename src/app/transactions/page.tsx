import { redirect } from 'next/navigation';
import { MainSidebar } from '@/components/layout/main-sidebar';
import { Button } from '@/components/ui/button';
import { Receipt, Calendar, MoreHorizontal, ExternalLink } from 'lucide-react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { getServerSession } from '@/lib/session';
import { getAPI } from '@/lib/api-instance';
import { format } from 'date-fns';
import { Badge } from '@/components/ui/badge';
import { TransactionsPagination } from '@/components/transactions/transactions-pagination';
import { SubscriptionEventType } from '@/types/api';

export const dynamic = 'force-dynamic'; // Opt out of static rendering

const ITEMS_PER_PAGE = 10;

async function getTransactions(page: number = 1) {
  const session = await getServerSession();
  if (!session?.user) {
    redirect('/');
  }

  const api = await getAPI();
  const result = await api.transactions.getTransactions({
    page,
    limit: ITEMS_PER_PAGE,
  });

  return {
    transactions: result.transactions,
    pagination: result.pagination,
    hasMore: result.pagination.currentPage < result.pagination.totalPages,
    total: result.pagination.totalItems,
  };
}

export default async function TransactionsPage({
  searchParams,
}: {
  searchParams: { page?: string };
}) {
  const currentPage = Number(searchParams.page) || 1;
  const { transactions, hasMore, total } = await getTransactions(currentPage);

  const startItem = (currentPage - 1) * ITEMS_PER_PAGE + 1;
  const endItem = Math.min(currentPage * ITEMS_PER_PAGE, total);

  function getEventTypeLabel(eventType: SubscriptionEventType): string {
    switch (eventType) {
      case 'payment':
        return 'Payment';
      case 'refund':
        return 'Refund';
      case 'failed':
        return 'Failed';
      case 'renewal':
        return 'Renewal';
      case 'cancellation':
        return 'Cancellation';
      default:
        return eventType;
    }
  }

  function getEventTypeColor(eventType: SubscriptionEventType): string {
    switch (eventType) {
      case 'payment':
        return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-100';
      case 'refund':
        return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-100';
      case 'failed':
        return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-100';
      case 'renewal':
        return 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-100';
      case 'cancellation':
        return 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-100';
      default:
        return 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-100';
    }
  }

  function getEtherscanLink(transactionHash: string | null, chainId: number): string | null {
    if (!transactionHash) return null;

    // Determine the correct Etherscan domain based on the chain ID
    let domain = 'etherscan.io';
    if (chainId === 11155111) {
      domain = 'sepolia.etherscan.io';
    } else if (chainId === 5) {
      domain = 'goerli.etherscan.io';
    } else if (chainId === 80001) {
      return `https://mumbai.polygonscan.com/tx/${transactionHash}`;
    } else if (chainId === 137) {
      return `https://polygonscan.com/tx/${transactionHash}`;
    } else if (chainId !== 1) {
      // Not mainnet, sepolia, goerli, polygon or mumbai - check if it's an EVM chain
      // For other testnets, we'd have to add specific domains
      return null;
    }

    return `https://${domain}/tx/${transactionHash}`;
  }

  return (
    <div className="flex h-screen bg-white dark:bg-neutral-900">
      <MainSidebar />
      <main className="flex-1 flex flex-col min-h-screen">
        <div className="flex-1 container mx-auto p-8 space-y-6">
          <div className="flex justify-between items-center">
            <h1 className="text-3xl font-bold">Transactions</h1>
          </div>

          <div className="flex items-center gap-4">
            <div className="flex-1">
              <Input placeholder="Search transactions..." className="max-w-sm" />
            </div>
            <Button variant="outline">Filter</Button>
          </div>

          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Transaction</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>Product</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                  <TableHead className="w-[50px]"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {transactions.map((transaction) => (
                  <TableRow key={transaction.id}>
                    <TableCell>
                      {transaction.transaction_hash ? (
                        <a
                          href={
                            getEtherscanLink(transaction.transaction_hash, transaction.chain_id) ||
                            '#'
                          }
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center text-blue-600 hover:underline"
                        >
                          <span className="text-sm truncate max-w-[120px]">
                            {transaction.transaction_hash.substring(0, 8)}...
                            {transaction.transaction_hash.substring(
                              transaction.transaction_hash.length - 6
                            )}
                          </span>
                          <ExternalLink className="h-3 w-3 ml-1" />
                        </a>
                      ) : (
                        <span className="text-sm text-muted-foreground">No transaction</span>
                      )}
                      {transaction.error_message && (
                        <div className="text-xs text-red-500 mt-1">
                          Error: {transaction.error_message}
                        </div>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge className={getEventTypeColor(transaction.event_type)}>
                        {getEventTypeLabel(transaction.event_type)}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1">
                        <Calendar className="h-3 w-3" />
                        <span className="text-sm">
                          {format(new Date(transaction.occurred_at), 'MMM d, yyyy HH:mm')}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col">
                        <span className="font-medium">
                          {transaction.customer_name || 'Unknown'}
                        </span>
                        <span className="text-sm text-muted-foreground">
                          {transaction.customer_email || 'No email'}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col">
                        <span className="font-medium">{transaction.product_name}</span>
                        <span className="text-sm text-muted-foreground">
                          {transaction.token_symbol} on {transaction.network_name}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="text-right font-medium">
                      ${(transaction.amount_in_cents / 100).toFixed(2)}
                    </TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-8 w-8">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem>View Details</DropdownMenuItem>
                          {transaction.event_type === 'payment' && (
                            <DropdownMenuItem>Issue Refund</DropdownMenuItem>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          {transactions.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 border rounded-lg bg-white dark:bg-neutral-900">
              <Receipt className="h-12 w-12 text-muted-foreground mb-4" />
              <p className="text-muted-foreground text-center mb-4">No transactions found.</p>
            </div>
          ) : null}
        </div>

        {/* Only show pagination when we have transactions */}
        {transactions.length > 0 && (
          <div className="container mx-auto px-8 pb-8">
            <TransactionsPagination
              currentPage={currentPage}
              hasMore={hasMore}
              startItem={startItem}
              endItem={endItem}
              total={total}
            />
          </div>
        )}
      </main>
    </div>
  );
}
