import { redirect } from 'next/navigation';
import { getServerSession } from '@/lib/session';
import { SubscriptionList } from '@/components/subscriptions/subscription-list';
import { PageHeader } from '@/components/page-header';
import { PageContainer } from '@/components/page-container';

/**
 * Subscriptions page component
 * Lists all subscriptions for the current account
 */
export default async function SubscriptionsPage() {
  const session = await getServerSession();
  if (!session) {
    redirect('/login');
  }

  return (
    <PageContainer>
      <PageHeader
        title="Subscriptions"
        description="Manage your customer subscriptions and recurring payments."
      />
      <SubscriptionList />
    </PageContainer>
  );
}
