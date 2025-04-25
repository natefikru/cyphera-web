import { MainSidebar } from '@/components/layout/main-sidebar';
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
import { requireAuth } from '@/lib/auth/require-auth';
import { getAPIContext } from '@/lib/cyphera-api/server-api';
import { CustomersPagination } from '@/components/customers/customers-pagination';
import { DeleteCustomerButton } from '@/components/customers/delete-customer-button';
import { EditCustomerButton } from '@/components/customers/edit-customer-button';
import { CreateCustomerButton } from '@/components/customers/create-customer-button';

export const dynamic = 'force-dynamic'; // Opt out of static rendering

const ITEMS_PER_PAGE = 10;

async function getCustomers(page: number = 1) {
  await requireAuth();
  const { api, userContext } = await getAPIContext();
  const customers = await api.customers.getCustomers(userContext, {
    limit: ITEMS_PER_PAGE,
    page: page,
  });
  return customers;
}

export default async function CustomersPage({ searchParams }: { searchParams: { page?: string } }) {
  const currentPage = Number(searchParams.page) || 1;
  const { customers, hasMore, total } = await getCustomers(currentPage);

  const startItem = total === 0 ? 0 : (currentPage - 1) * ITEMS_PER_PAGE + 1;
  const endItem = Math.min(currentPage * ITEMS_PER_PAGE, total);

  return (
    <div className="flex h-screen bg-white dark:bg-neutral-900">
      <MainSidebar />
      <main className="flex-1 flex flex-col min-h-screen">
        <div className="flex-1 container mx-auto p-8 space-y-6">
          <div className="flex justify-between items-center">
            <h1 className="text-3xl font-bold">Customers</h1>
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
                    <TableCell className="text-right font-medium">
                      ${customer.balance?.toLocaleString() ?? '0.00'}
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
            <div className="space-y-4">
              <CustomersPagination
                currentPage={currentPage}
                hasMore={hasMore}
                startItem={startItem}
                endItem={endItem}
                total={total}
              />
            </div>
          )}
        </div>
        {total > 0 && (
          <div className="container mx-auto px-8 pb-8">
            <CustomersPagination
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
