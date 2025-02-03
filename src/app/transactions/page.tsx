import { getSession } from '@auth0/nextjs-auth0';
import { redirect } from 'next/navigation';
import { MainSidebar } from '@/components/layout/main-sidebar';
import { Button } from '@/components/ui/button';
import { Receipt, MoreHorizontal, ArrowUpRight, ArrowDownRight } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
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

interface Transaction {
  id: string;
  date: string;
  type: 'charge' | 'refund';
  amount: number;
  status: 'succeeded' | 'failed' | 'pending';
  customer: string;
  description: string;
  paymentMethod: string;
}

export default async function TransactionsPage() {
  const session = await getSession();

  if (!session?.user) {
    redirect('/');
  }

  // Placeholder data - will be replaced with API calls
  const transactions: Transaction[] = [
    {
      id: 'txn_1',
      date: '2024-03-20',
      type: 'charge',
      amount: 299.99,
      status: 'succeeded',
      customer: 'Acme Corporation',
      description: 'Enterprise Plan - Monthly',
      paymentMethod: 'Visa •••• 4242',
    },
    {
      id: 'txn_2',
      date: '2024-03-19',
      type: 'refund',
      amount: 99.99,
      status: 'succeeded',
      customer: 'Tech Startup Inc',
      description: 'Partial Refund - Service Credit',
      paymentMethod: 'Mastercard •••• 5555',
    },
  ];

  const getStatusColor = (status: Transaction['status']) => {
    switch (status) {
      case 'succeeded':
        return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-100';
      case 'failed':
        return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-100';
      case 'pending':
        return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-100';
      default:
        return 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-100';
    }
  };

  const getTypeIcon = (type: Transaction['type']) => {
    switch (type) {
      case 'charge':
        return <ArrowUpRight className="h-4 w-4 text-green-600" />;
      case 'refund':
        return <ArrowDownRight className="h-4 w-4 text-red-600" />;
      default:
        return null;
    }
  };

  return (
    <div className="flex h-screen bg-white dark:bg-neutral-900">
      <MainSidebar />
      <main className="flex-1 overflow-y-auto">
        <div className="container mx-auto p-8 space-y-6">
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
                  <TableHead>Date</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead>Payment Method</TableHead>
                  <TableHead className="w-[50px]"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {transactions.map((transaction) => (
                  <TableRow key={transaction.id}>
                    <TableCell className="font-medium">{transaction.date}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1">
                        {getTypeIcon(transaction.type)}
                        <span className="capitalize">{transaction.type}</span>
                      </div>
                    </TableCell>
                    <TableCell
                      className={transaction.type === 'refund' ? 'text-red-600' : 'text-green-600'}
                    >
                      ${transaction.amount.toLocaleString()}
                    </TableCell>
                    <TableCell>
                      <Badge className={getStatusColor(transaction.status)}>
                        {transaction.status}
                      </Badge>
                    </TableCell>
                    <TableCell>{transaction.customer}</TableCell>
                    <TableCell className="max-w-[200px] truncate">
                      {transaction.description}
                    </TableCell>
                    <TableCell>{transaction.paymentMethod}</TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-8 w-8">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem>View Details</DropdownMenuItem>
                          <DropdownMenuItem>Download Receipt</DropdownMenuItem>
                          {transaction.type === 'charge' && (
                            <DropdownMenuItem className="text-red-600">
                              Issue Refund
                            </DropdownMenuItem>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          {transactions.length === 0 && (
            <div className="flex flex-col items-center justify-center py-12 border rounded-lg bg-white dark:bg-neutral-900">
              <Receipt className="h-12 w-12 text-muted-foreground mb-4" />
              <p className="text-muted-foreground text-center">No transactions found.</p>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
