'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/components/ui/use-toast';
import { RefreshCw, ExternalLink } from 'lucide-react';
import { WalletResponse } from '@/types/api';
import { CircleAPI } from '@/services/cyphera-api/circle';

interface CircleWalletBalancesProps {
  wallet: WalletResponse;
}

interface BalanceData {
  usdc?: string;
  native?: string;
}

/**
 * CircleWalletBalances
 *
 * Displays token balances for a Circle wallet
 */
export function CircleWalletBalances({ wallet }: CircleWalletBalancesProps) {
  const [balances, setBalances] = useState<BalanceData>({});
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();

  const fetchBalances = async () => {
    if (!wallet.circle_data || !wallet.circle_data.circle_wallet_id) {
      setError('This is not a Circle wallet or wallet data is missing');
      setIsLoading(false);
      return;
    }

    try {
      setIsLoading(true);
      setError(null);

      // Use the backend API instead of direct SDK calls
      const circleApi = new CircleAPI();
      const balancesResponse = await circleApi.getWalletBalance(
        wallet.circle_data.circle_wallet_id,
        { includeAll: true }
      );

      if (balancesResponse && balancesResponse.data && balancesResponse.data.balances) {
        const updatedBalances: BalanceData = {};

        // Process balances
        balancesResponse.data.balances.forEach((balance: any) => {
          if (balance.token && balance.token.symbol.toLowerCase() === 'usdc') {
            // Format USDC balance with 6 decimal places
            const usdcAmount = (parseFloat(balance.amount || '0') / 1000000).toFixed(6);
            updatedBalances.usdc = usdcAmount;
          } else if (balance.token === null || balance.token.symbol === '') {
            // This is likely the native token (ETH, AVAX, etc)
            const nativeAmount = (parseFloat(balance.amount || '0') / 1e18).toFixed(6);
            updatedBalances.native = nativeAmount;
          }
        });

        setBalances(updatedBalances);
      } else {
        setError('No balance information available');
      }
    } catch (err) {
      console.error('Failed to fetch balances:', err);
      setError(err instanceof Error ? err.message : 'Failed to fetch balances');
      toast({
        title: 'Error',
        description: 'Failed to load wallet balances',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  const handleRefresh = () => {
    setIsRefreshing(true);
    fetchBalances();
  };

  // Get block explorer URL based on network
  const getExplorerUrl = () => {
    if (!wallet.wallet_address) return '#';

    const chainId = wallet.circle_data?.chain_id;
    const address = wallet.wallet_address;

    // Default to Ethereum mainnet
    if (!chainId) return `https://etherscan.io/address/${address}`;

    // Map chainId to explorer
    switch (chainId) {
      case 1:
        return `https://etherscan.io/address/${address}`;
      case 5:
        return `https://goerli.etherscan.io/address/${address}`;
      case 11155111:
        return `https://sepolia.etherscan.io/address/${address}`;
      case 137:
        return `https://polygonscan.com/address/${address}`;
      case 80001:
        return `https://mumbai.polygonscan.com/address/${address}`;
      case 43114:
        return `https://snowtrace.io/address/${address}`;
      case 43113:
        return `https://testnet.snowtrace.io/address/${address}`;
      default:
        return `https://etherscan.io/address/${address}`;
    }
  };

  useEffect(() => {
    fetchBalances();
  }, [wallet.circle_data?.circle_wallet_id]);

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="text-lg">Wallet Balances</CardTitle>
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={handleRefresh}
            disabled={isLoading || isRefreshing}
            className="h-8 w-8 p-0"
          >
            <RefreshCw className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
            <span className="sr-only">Refresh</span>
          </Button>
          <Button variant="ghost" size="sm" className="h-8 w-8 p-0" asChild>
            <a href={getExplorerUrl()} target="_blank" rel="noopener noreferrer">
              <ExternalLink className="h-4 w-4" />
              <span className="sr-only">View on Explorer</span>
            </a>
          </Button>
        </div>
      </CardHeader>

      <CardContent>
        {isLoading ? (
          <div className="space-y-2">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
        ) : error ? (
          <div className="text-center py-4">
            <p className="text-muted-foreground text-sm mb-2">{error}</p>
            <Button variant="outline" size="sm" onClick={handleRefresh}>
              Try Again
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex flex-col gap-1">
              <div className="flex justify-between items-center">
                <span className="text-sm font-medium">USDC Balance</span>
                <span className="text-lg font-semibold">{balances.usdc || '0.00'} USDC</span>
              </div>
              {balances.native && (
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium">Native Token</span>
                  <span className="text-lg font-semibold">
                    {balances.native} {wallet.network_type?.split('_')[0]?.toUpperCase() || 'ETH'}
                  </span>
                </div>
              )}
              {Object.keys(balances).length === 0 && (
                <p className="text-sm text-muted-foreground text-center py-2">
                  No balances found for this wallet
                </p>
              )}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
