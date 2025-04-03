import { requireAuth } from '@/lib/session';
import { getAPI } from '@/lib/api-instance';
import { notFound } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowLeftIcon } from 'lucide-react';
import Link from 'next/link';

/**
 * Send page for Circle wallets
 * Currently a placeholder - would be implemented in the future
 */
export default async function SendPage({ params }: { params: { id: string } }) {
  // Ensure user is authenticated
  await requireAuth();

  // Get wallet data from the API
  const api = await getAPI();
  const wallet = await api.wallets.getWalletById(params.id).catch(() => null);

  // Check if wallet exists and is a Circle wallet
  if (!wallet || !wallet.metadata?.circleWalletID) {
    notFound();
  }

  return (
    <div className="container py-8 max-w-3xl">
      <div className="mb-6">
        <Link href={`/wallets/${params.id}/details`}>
          <Button variant="outline" className="flex items-center gap-2">
            <ArrowLeftIcon className="h-4 w-4" />
            Back to Wallet Details
          </Button>
        </Link>
      </div>

      <h1 className="text-2xl font-bold mb-6">Send Funds</h1>

      <Card>
        <CardHeader>
          <CardTitle>Send from Circle Wallet</CardTitle>
          <CardDescription>Send funds from your Circle wallet to another address</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="p-8 bg-slate-50 dark:bg-slate-800 rounded-md flex items-center justify-center">
            <p className="text-muted-foreground">
              The send functionality will be implemented in a future update.
            </p>
          </div>

          <div className="flex justify-end">
            <Link href={`/wallets/${params.id}/details`}>
              <Button variant="outline">Cancel</Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
