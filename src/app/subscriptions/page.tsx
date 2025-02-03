import { getSession } from '@auth0/nextjs-auth0';
import { redirect } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { MainSidebar } from '@/components/layout/main-sidebar';
import { Button } from '@/components/ui/button';
import { Plus, CreditCard } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

interface Subscription {
  id: string;
  name: string;
  status: 'active' | 'canceled' | 'past_due';
  customer: string;
  amount: number;
  interval: 'monthly' | 'yearly';
  startDate: string;
  nextBilling: string;
}

export default async function SubscriptionsPage() {
  const session = await getSession();

  if (!session?.user) {
    redirect('/');
  }

  // Placeholder data - will be replaced with API calls
  const subscriptions: Subscription[] = [
    {
      id: '1',
      name: 'Enterprise Plan',
      status: 'active',
      customer: 'Acme Corp',
      amount: 299,
      interval: 'monthly',
      startDate: '2024-01-01',
      nextBilling: '2024-04-01',
    },
    {
      id: '2',
      name: 'Team Plan',
      status: 'past_due',
      customer: 'Startup Inc',
      amount: 999,
      interval: 'yearly',
      startDate: '2023-06-15',
      nextBilling: '2024-06-15',
    },
  ];

  const getStatusColor = (status: Subscription['status']) => {
    switch (status) {
      case 'active':
        return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-100';
      case 'canceled':
        return 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-100';
      case 'past_due':
        return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-100';
      default:
        return 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-100';
    }
  };

  return (
    <div className="flex h-screen bg-white dark:bg-neutral-900">
      <MainSidebar />
      <main className="flex-1 overflow-y-auto">
        <div className="container mx-auto p-8 space-y-6">
          <div className="flex justify-between items-center">
            <h1 className="text-3xl font-bold">Subscriptions</h1>
            <Button className="flex items-center gap-2">
              <Plus className="h-4 w-4" />
              Create Subscription
            </Button>
          </div>

          <div className="grid grid-cols-1 gap-6">
            {subscriptions.map((subscription) => (
              <Card key={subscription.id} className="hover:shadow-lg transition-shadow">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div className="space-y-1">
                      <CardTitle className="text-xl">{subscription.name}</CardTitle>
                      <CardDescription>{subscription.customer}</CardDescription>
                    </div>
                    <Badge className={`${getStatusColor(subscription.status)} capitalize`}>
                      {subscription.status.replace('_', ' ')}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div>
                      <p className="text-sm text-muted-foreground">Amount</p>
                      <p className="font-medium">
                        ${subscription.amount}/{subscription.interval}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Start Date</p>
                      <p className="font-medium">{subscription.startDate}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Next Billing</p>
                      <p className="font-medium">{subscription.nextBilling}</p>
                    </div>
                    <div className="flex items-center justify-end md:justify-start gap-2">
                      <Button variant="outline" size="sm">
                        View Details
                      </Button>
                      <Button variant="outline" size="sm">
                        Manage
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {subscriptions.length === 0 && (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12">
                <CreditCard className="h-12 w-12 text-muted-foreground mb-4" />
                <p className="text-muted-foreground text-center mb-4">
                  No subscriptions found. Create your first subscription to get started.
                </p>
                <Button className="flex items-center gap-2">
                  <Plus className="h-4 w-4" />
                  Create Subscription
                </Button>
              </CardContent>
            </Card>
          )}
        </div>
      </main>
    </div>
  );
}
