'use client';

import { Button } from '@/components/ui/button';
import { CreditCard, Calendar, MoreHorizontal } from 'lucide-react';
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
import { SubscriptionsPagination } from '@/components/subscriptions/subscriptions-pagination';
import { PaginatedResponse } from '@/types/common';
import { SubscriptionResponse } from '@/types/subscription';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';

const ITEMS_PER_PAGE = 10;

export default function SubscriptionsPage() {
  const [subscriptionsData, setSubscriptionsData] = useState<PaginatedResponse<SubscriptionResponse> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  const searchParams = useSearchParams();
  const currentPage = Number(searchParams.get('page')) || 1;

  useEffect(() => {
    async function fetchSubscriptions() {
      try {
        setLoading(true);
        setError(null);
        
        const response = await fetch(`/api/subscriptions?page=${currentPage}&limit=${ITEMS_PER_PAGE}`);

        if (!response.ok) {
          throw new Error(`Failed to fetch subscriptions: ${response.statusText}`);
        }

        const result = await response.json();
        setSubscriptionsData(result);
      } catch (err) {
        console.error('Failed to fetch subscriptions:', err);
        setError(err instanceof Error ? err.message : 'Failed to fetch subscriptions');
      } finally {
        setLoading(false);
      }
    }

    fetchSubscriptions();
  }, [currentPage]);

  function getStatusColor(status: string) {
    switch (status) {
      case 'active':
        return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-100';
      case 'canceled':
        return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-100';
      case 'past_due':
        return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-100';
      case 'expired':
        return 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-100';
      default:
        return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-100';
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="text-muted-foreground">Loading subscriptions...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="text-red-500">Error: {error}</div>
      </div>
    );
  }

  const subscriptions = subscriptionsData?.data || [];
  const total = subscriptionsData?.pagination?.total_items || 0;
  const hasMore = subscriptionsData?.has_more || false;
  const startItem = total === 0 ? 0 : (currentPage - 1) * ITEMS_PER_PAGE + 1;
  const endItem = Math.min(currentPage * ITEMS_PER_PAGE, total);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <div className="flex-1">
          <Input placeholder="Search subscriptions..." className="max-w-sm" />
        </div>
        <Button variant="outline">Filter</Button>
      </div>

      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Status</TableHead>
              <TableHead>Customer</TableHead>
              <TableHead>Product</TableHead>
              <TableHead>Period</TableHead>
              <TableHead className="text-right">Amount</TableHead>
              <TableHead className="w-[50px]"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {subscriptions.map((subscription) => (
              <TableRow key={subscription.id}>
                <TableCell>
                  <Badge className={getStatusColor(subscription.status)}>
                    {subscription.status.charAt(0).toUpperCase() + subscription.status.slice(1)}
                  </Badge>
                </TableCell>
                <TableCell>
                  <div className="flex flex-col">
                    <span className="font-medium">
                      {subscription.customer_name || 'Unknown'}
                    </span>
                    <span className="text-sm text-muted-foreground">
                      {subscription.customer_email || 'No email'}
                    </span>
                  </div>
                </TableCell>
                <TableCell>
                  <div className="flex flex-col">
                    <span className="font-medium">{subscription.product.name}</span>
                    <span className="text-sm text-muted-foreground">
                      {subscription.product_token.token_symbol} on{' '}
                      {subscription.product_token.network_name}
                    </span>
                  </div>
                </TableCell>
                <TableCell>
                  <div className="flex flex-col">
                    <div className="flex items-center gap-1">
                      <Calendar className="h-3 w-3" />
                      <span className="text-sm">
                        {format(new Date(subscription.current_period_start), 'MMM d, yyyy')}
                      </span>
                    </div>
                    <div className="flex items-center gap-1">
                      <span className="text-sm text-muted-foreground">
                        to {format(new Date(subscription.current_period_end), 'MMM d, yyyy')}
                      </span>
                    </div>
                  </div>
                </TableCell>
                <TableCell className="text-right font-medium">
                  ${(subscription.price.unit_amount_in_pennies / 100).toFixed(2)}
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
                      <DropdownMenuItem>Cancel Subscription</DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <div className="flex items-center justify-between">
        <div className="text-sm text-muted-foreground">
          {total > 0 ? `Showing ${startItem} to ${endItem} of ${total} subscriptions` : 'No subscriptions found'}
        </div>
        <SubscriptionsPagination
          currentPage={currentPage}
          hasMore={hasMore}
          startItem={startItem}
          endItem={endItem}
          total={total}
        />
      </div>
    </div>
  );
}
