'use client';

import { Button } from '@/components/ui/button';
import { Calendar, MoreHorizontal, ExternalLink } from 'lucide-react';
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
import { format } from 'date-fns';
import { Badge } from '@/components/ui/badge';
import { SubscriptionEventType } from '@/types/subscription_event';
import { generateExplorerLink } from '@/lib/utils/explorers';
import { TransactionsPagination } from '@/components/transactions/transactions-pagination';
import { useSearchParams } from 'next/navigation';
import { useTransactions, useNetworks } from '@/lib/hooks/use-merchant-data';
import { TableSkeleton } from '@/components/ui/loading-skeleton';

const ITEMS_PER_PAGE = 10;

export default function TransactionsPage() {
  const searchParams = useSearchParams();
  const currentPage = Number(searchParams.get('page')) || 1;

  // Use React Query hooks instead of manual state management
  const {
    data: transactionsData,
    isLoading: transactionsLoading,
    error: transactionsError,
  } = useTransactions(currentPage, ITEMS_PER_PAGE);
  const { data: networks, isLoading: networksLoading, error: networksError } = useNetworks(true);

  const loading = transactionsLoading || networksLoading;
  const error = transactionsError || networksError;

  function getEventTypeLabel(eventType: SubscriptionEventType): string {
    switch (eventType) {
      case 'redeemed':
        return 'Paid';
      case 'failed':
        return 'Failed';
      case 'failed_redemption':
        return 'Failed';
      default:
        return eventType;
    }
  }

  function getEventTypeColor(eventType: SubscriptionEventType): string {
    switch (eventType) {
      case 'redeemed':
        return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-100';
      case 'failed':
        return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-100';
      case 'failed_redemption':
        return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-100';
      default:
        return 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-100';
    }
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div className="h-10 w-32 bg-muted animate-pulse rounded-md" />
        </div>
        <div className="flex items-center gap-4">
          <div className="h-10 w-64 bg-muted animate-pulse rounded-md" />
          <div className="h-10 w-20 bg-muted animate-pulse rounded-md" />
        </div>
        <TableSkeleton rows={ITEMS_PER_PAGE} />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex h-[200px] items-center justify-center">
        <div className="text-center">
          <p className="text-muted-foreground">
            Error loading transactions: {error instanceof Error ? error.message : 'Unknown error'}
          </p>
        </div>
      </div>
    );
  }

  if (!transactionsData || !networks) {
    return (
      <div className="flex h-[200px] items-center justify-center">
        <div className="text-center">
          <p className="text-muted-foreground">Failed to load data</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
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
            {transactionsData?.data?.map((transaction) => {
              const explorerLink = generateExplorerLink(
                networks,
                transaction.network.chain_id,
                'tx',
                transaction.transaction_hash
              );

              return (
                <TableRow key={transaction.id}>
                  <TableCell>
                    {transaction.transaction_hash ? (
                      <a
                        href={explorerLink || '#'}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`flex items-center ${explorerLink ? 'text-blue-600 hover:underline' : 'text-muted-foreground cursor-not-allowed'}`}
                        title={explorerLink ? 'View on explorer' : 'Explorer link unavailable'}
                      >
                        <span className="text-sm truncate max-w-[120px]">
                          {transaction.transaction_hash.substring(0, 8)}...
                          {transaction.transaction_hash.substring(
                            transaction.transaction_hash.length - 6
                          )}
                        </span>
                        {explorerLink && <ExternalLink className="h-3 w-3 ml-1" />}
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
                        {format(new Date(transaction.event_occurred_at), 'MMM d, yyyy')}
                      </span>
                    </div>
                    <div className="text-sm text-muted-foreground">
                      {format(new Date(transaction.event_occurred_at), 'h:mm a')}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-col">
                      <span className="font-medium">{transaction.customer.name || 'Unknown'}</span>
                      <span className="text-sm text-muted-foreground">
                        {transaction.customer.email || 'No email'}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-col">
                      <span className="font-medium">{transaction.product_name}</span>
                      <span className="text-sm text-muted-foreground">
                        {transaction.product_token.token_symbol} on {transaction.network.name}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell className="text-right font-medium">
                    ${(transaction.event_amount_in_cents / 100).toFixed(2)}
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
                        {explorerLink && (
                          <DropdownMenuItem>
                            <a
                              href={explorerLink}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex items-center"
                            >
                              View on Explorer
                              <ExternalLink className="h-3 w-3 ml-1" />
                            </a>
                          </DropdownMenuItem>
                        )}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>

      <div className="flex items-center justify-between">
        <div className="text-sm text-muted-foreground">
          {transactionsData?.data?.length || 0} transactions found
        </div>
        <TransactionsPagination pageData={transactionsData!} />
      </div>
    </div>
  );
}
