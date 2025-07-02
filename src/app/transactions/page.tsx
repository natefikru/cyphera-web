'use client';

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
import { format } from 'date-fns';
import { Badge } from '@/components/ui/badge';
import { SubscriptionEventType } from '@/types/subscription_event';
import { generateExplorerLink } from '@/lib/utils/explorers';
import { TransactionsPagination } from '@/components/transactions/transactions-pagination';
import { PaginatedResponse } from '@/types/common';
import { SubscriptionEventResponse } from '@/types/subscription_event';
import { NetworkWithTokensResponse } from '@/types/network';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';

const ITEMS_PER_PAGE = 10;

export default function TransactionsPage() {
  const [transactionsData, setTransactionsData] = useState<PaginatedResponse<SubscriptionEventResponse> | null>(null);
  const [networks, setNetworks] = useState<NetworkWithTokensResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  const searchParams = useSearchParams();
  const currentPage = Number(searchParams.get('page')) || 1;

  useEffect(() => {
    async function fetchData() {
      try {
        setLoading(true);
        setError(null);
        
        // Fetch transactions and networks in parallel
        const [transactionsResponse, networksResponse] = await Promise.all([
          fetch(`/api/transactions?page=${currentPage}&limit=${ITEMS_PER_PAGE}`),
          fetch('/api/networks?active=true')
        ]);

        if (!transactionsResponse.ok) {
          throw new Error(`Failed to fetch transactions: ${transactionsResponse.statusText}`);
        }

        if (!networksResponse.ok) {
          throw new Error(`Failed to fetch networks: ${networksResponse.statusText}`);
        }

        const transactionsResult = await transactionsResponse.json();
        const networksResult = await networksResponse.json();

        setTransactionsData(transactionsResult);
        setNetworks(networksResult || []);
      } catch (err) {
        console.error('Failed to fetch data:', err);
        setError(err instanceof Error ? err.message : 'Failed to fetch data');
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, [currentPage]);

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
      <div className="flex h-screen bg-white dark:bg-neutral-900">
        <MainSidebar />
        <main className="flex-1 flex flex-col min-h-screen">
          <div className="flex-1 container mx-auto p-8 space-y-6">
            <h1 className="text-3xl font-bold">Transactions</h1>
            <div className="flex items-center justify-center py-8">
              <div className="text-muted-foreground">Loading transactions...</div>
            </div>
          </div>
        </main>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex h-screen bg-white dark:bg-neutral-900">
        <MainSidebar />
        <main className="flex-1 flex flex-col min-h-screen">
          <div className="flex-1 container mx-auto p-8 space-y-6">
            <h1 className="text-3xl font-bold">Transactions</h1>
            <div className="flex items-center justify-center py-8">
              <div className="text-red-500">Error: {error}</div>
            </div>
          </div>
        </main>
      </div>
    );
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
                            {format(new Date(transaction.event_occurred_at), 'MMM d, yyyy HH:mm')}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-col">
                          <span className="font-medium">
                            {transaction.customer.name || 'Unknown'}
                          </span>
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
                            {transaction.event_type === 'redeemed' && (
                              <DropdownMenuItem>Issue Refund</DropdownMenuItem>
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

          {(!transactionsData?.data || transactionsData.data.length === 0) ? (
            <div className="flex flex-col items-center justify-center py-12 border rounded-lg bg-white dark:bg-neutral-900">
              <Receipt className="h-12 w-12 text-muted-foreground mb-4" />
              <p className="text-muted-foreground text-center mb-4">No transactions found.</p>
            </div>
          ) : null}
        </div>

        {(transactionsData?.pagination?.total_items || 0) > 0 && transactionsData && (
          <div className="container mx-auto px-8 pb-8">
            <TransactionsPagination pageData={transactionsData} />
          </div>
        )}
      </main>
    </div>
  );
}
