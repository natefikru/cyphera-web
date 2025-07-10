'use client';

import { Button } from '@/components/ui/button';
import { Users2, Mail, MoreHorizontal } from 'lucide-react';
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
import { CustomersPagination } from '@/components/customers/customers-pagination';
import { DeleteCustomerButton } from '@/components/customers/delete-customer-button';
import { EditCustomerButton } from '@/components/customers/edit-customer-button';
import { CreateCustomerButton } from '@/components/customers/create-customer-button';
import { useSearchParams } from 'next/navigation';
import { useCustomers } from '@/lib/hooks/use-merchant-data';
import { TableSkeleton } from '@/components/ui/loading-skeleton';

const ITEMS_PER_PAGE = 10;

export default function MerchantCustomersPage() {
  const searchParams = useSearchParams();
  const currentPage = Number(searchParams.get('page')) || 1;
  
  const { data: customersData, isLoading: loading, error } = useCustomers(currentPage, ITEMS_PER_PAGE);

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
      <div className="flex items-center justify-center py-8">
        <div className="text-red-500">Error: {error.message}</div>
      </div>
    );
  }

  const customers = customersData?.data || [];

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <CreateCustomerButton />
      </div>

      <div className="flex items-center gap-4">
        <div className="flex-1">
          <Input placeholder="Search customers..." className="max-w-sm" />
        </div>
        <Button variant="outline">Filter</Button>
      </div>

      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Customer</TableHead>
              <TableHead>Email</TableHead>
              <TableHead className="text-right">Revenue</TableHead>
              <TableHead className="w-[50px]"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {customers.map((customer) => (
              <TableRow key={customer.id}>
                <TableCell>
                  <div className="flex items-center gap-3">
                    <div className="flex flex-col">
                      <span className="font-medium">{customer.name}</span>
                    </div>
                  </div>
                </TableCell>
                <TableCell>
                  <div className="flex flex-col text-sm">
                    <span className="flex items-center gap-1">
                      <Mail className="h-3 w-3" />
                      {customer.email}
                    </span>
                  </div>
                </TableCell>
                <TableCell className="text-right">
                  <span className="text-sm text-muted-foreground">$0.00</span>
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
                      <EditCustomerButton customer={customer} />
                      <DeleteCustomerButton customerId={customer.id} />
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {customers.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-12 border rounded-lg bg-white dark:bg-neutral-900">
          <Users2 className="h-12 w-12 text-muted-foreground mb-4" />
          <p className="text-muted-foreground text-center mb-4">
            No customers found. Add your first customer to get started.
          </p>
          <CreateCustomerButton />
        </div>
      ) : (
        customersData && (
          <div className="space-y-4">
            <CustomersPagination pageData={customersData} />
          </div>
        )
      )}
    </div>
  );
} 