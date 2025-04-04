'use client';

import { useEffect, useState } from 'react';
import { ChevronLeft, RefreshCw } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { getAPI } from '@/lib/api-instance';
import { WalletResponse } from '@/types/api';
import { WalletDetailsTabs } from '@/components/wallets/wallet-details-tabs';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/components/ui/use-toast';
import { Badge } from '@/components/ui/badge';

interface WalletDetailsPageProps {
  params: {
    id: string;
  };
}

export default function WalletDetailsPage({ params }: WalletDetailsPageProps) {
  const [wallet, setWallet] = useState<WalletResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();

  // Helper function to get status badge for Circle wallets
  const getStatusBadge = (state: string) => {
    switch (state.toLowerCase()) {
      case 'active':
        return (
          <Badge className="bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-100">
            Active
          </Badge>
        );
      case 'pending':
        return (
          <Badge className="bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-100">
            Pending
          </Badge>
        );
      default:
        return <Badge variant="outline">{state}</Badge>;
    }
  };

  const fetchWallet = async () => {
    try {
      setIsLoading(true);
      const api = await getAPI();
      const walletData = await api.wallets.getWallet(params.id);
      setWallet(walletData);
      setError(null);
    } catch (err) {
      console.error('Failed to fetch wallet:', err);
      setError(err instanceof Error ? err.message : 'Failed to fetch wallet');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  // Handle refresh
  const handleRefresh = () => {
    setIsRefreshing(true);
    fetchWallet();
  };

  useEffect(() => {
    fetchWallet();
  }, [params.id]);

  return (
    <div className="container mx-auto py-6 space-y-8">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Link href="/wallets">
            <Button variant="ghost" size="icon">
              <ChevronLeft className="h-5 w-5" />
            </Button>
          </Link>
          <h1 className="text-2xl font-bold">Wallet Details</h1>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={handleRefresh}
          disabled={isLoading || isRefreshing}
          className="gap-2"
        >
          <RefreshCw className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      {isLoading && (
        <div className="space-y-4">
          <Skeleton className="h-12 w-[250px]" />
          <Skeleton className="h-[300px] w-full" />
        </div>
      )}

      {error && (
        <Card>
          <CardHeader>
            <CardTitle className="text-red-500">Error Loading Wallet</CardTitle>
          </CardHeader>
          <CardContent>
            <p>{error}</p>
            <Button className="mt-4" onClick={fetchWallet}>
              Try Again
            </Button>
          </CardContent>
        </Card>
      )}

      {!isLoading && !error && wallet && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle className="text-xl flex items-center gap-2">
                  {wallet.nickname || 'Unnamed Wallet'}
                  {wallet.circle_data &&
                    wallet.circle_data.state &&
                    getStatusBadge(wallet.circle_data.state)}
                </CardTitle>
                {wallet.is_primary && <Badge variant="secondary">Primary</Badge>}
              </CardHeader>
              <CardContent>
                <div className="flex flex-col space-y-2">
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Address:</span>
                    <div className="flex items-center gap-1">
                      <span className="font-mono text-sm truncate max-w-[200px]">
                        {wallet.wallet_address}
                      </span>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6"
                        onClick={() => {
                          navigator.clipboard.writeText(wallet.wallet_address);
                          toast({
                            title: 'Address Copied',
                            description: 'Wallet address copied to clipboard',
                          });
                        }}
                      >
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          className="h-4 w-4"
                        >
                          <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                          <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                        </svg>
                      </Button>
                    </div>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Type:</span>
                    <span>
                      {wallet.wallet_type === 'circle_wallet' || wallet.circle_data
                        ? 'Circle Wallet'
                        : 'Standard Wallet'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Network:</span>
                    <span>{wallet.network_type}</span>
                  </div>
                  {wallet.circle_data && wallet.circle_data.chain_id && (
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">Chain ID:</span>
                      <span>{wallet.circle_data.chain_id}</span>
                    </div>
                  )}
                  {wallet.last_used_at && (
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">Last Used:</span>
                      <span>{new Date(wallet.last_used_at * 1000).toLocaleString()}</span>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          <WalletDetailsTabs wallet={wallet} />
        </>
      )}
    </div>
  );
}
