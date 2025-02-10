import { redirect } from 'next/navigation';
import { getServerSession } from '@/lib/session';
import { TransactionList } from '@/components/transactions/transaction-list';
import { PageHeader } from '@/components/page-header';
import { PageContainer } from '@/components/page-container';

/**
 * Transactions page component
 * Lists all transactions for the current account
 */
export default async function TransactionsPage() {
  const session = await getServerSession();
  if (!session) {
    redirect('/login');
  }

  return (
    <PageContainer>
      <PageHeader title="Transactions" description="View and manage your payment transactions." />
      <TransactionList />
    </PageContainer>
  );
}
