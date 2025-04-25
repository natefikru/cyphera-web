'use client';

import React from 'react';
import { ExternalLink } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
  getBlockchainInfo,
  formatAddress,
  getAddressExplorerUrl,
  getBlockchainFromWalletId,
} from '@/lib/blockchain/constants';
import { cn } from '@/lib/utils/index';
import { useState, useEffect, useRef } from 'react';
import { useToast } from '@/components/ui/use-toast';
import { RefreshCw, TrendingUp, TrendingDown, AlertCircle } from 'lucide-react';
import { WalletResponse } from '@/types/api';
import { CircleAPI } from '@/services/cyphera-api/circle';
import { useCircleSDK } from '@/hooks/use-circle-sdk';
import type { UserRequestContext } from '@/services/cyphera-api/api';

// Simple Progress component since we don't have the shadcn/ui one
const Progress = ({ value = 0, className }: { value?: number; className?: string }) => (
  <div className={cn('w-full bg-secondary overflow-hidden', className)}>
    <div
      className="h-full bg-primary transition-all duration-500 ease-in-out"
      style={{ width: `${Math.max(0, Math.min(100, value))}%` }}
    />
  </div>
);

interface CircleWalletBalancesProps {
  wallet: WalletResponse;
  workspaceId: string;
}

interface TokenBalance {
  tokenId: string;
  symbol: string;
  amount: string;
  amountInDecimal: number;
  decimals: number;
  usdValue?: string;
  isNative: boolean;
  tokenAddress?: string;
  previousAmount?: number;
  change?: number;
  changePercent?: number;
}

interface BalanceData {
  tokens: TokenBalance[];
  totalValue: string;
  lastUpdated: Date;
}

/**
 * CircleWalletBalances
 *
 * Displays token balances for a Circle wallet with detailed formatting
 * and balance change tracking
 */
export function CircleWalletBalances({ wallet, workspaceId }: CircleWalletBalancesProps) {
  const [balanceData, setBalanceData] = useState<BalanceData>({
    tokens: [],
    totalValue: '0.00',
    lastUpdated: new Date(),
  });
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();
  const { userToken } = useCircleSDK();
  const previousBalancesRef = useRef<Record<string, number>>({});

  const fetchBalances = async () => {
    if (!wallet.circle_data || !wallet.circle_data.circle_wallet_id) {
      setError('This is not a Circle wallet or wallet data is missing');
      setIsLoading(false);
      return;
    }

    if (!userToken || !workspaceId) {
      setError('Missing user token or workspace ID for balance check.');
      setIsLoading(false);
      return;
    }

    try {
      setIsLoading(true);
      setError(null);

      // Capture current balances before fetching new ones
      const currentBalances = balanceData.tokens.reduce(
        (acc, token) => {
          acc[token.tokenId] = token.amountInDecimal;
          return acc;
        },
        {} as Record<string, number>
      );

      // Create context for the API call
      const context: UserRequestContext = {
        access_token: userToken,
        workspace_id: workspaceId,
      };

      // Use the backend API instead of direct SDK calls
      const circleApi = new CircleAPI();
      const balancesResponse = await circleApi.getWalletBalance(
        context,
        wallet.circle_data.circle_wallet_id,
        { include_all: true }
      );

      if (balancesResponse?.data?.balances) {
        // Process all tokens in the response
        const tokens: TokenBalance[] = balancesResponse.data.balances.map((balance: any) => {
          const isNative = !balance.token || !balance.token.symbol;
          const symbol = isNative ? getChainNativeSymbol(wallet) : balance.token.symbol;

          const decimals = isNative
            ? 18 // Most native tokens use 18 decimals
            : balance.token.decimals || (symbol.toLowerCase() === 'usdc' ? 6 : 18);

          const rawAmount = balance.amount || '0';
          const amountInDecimal = parseFloat(rawAmount) / Math.pow(10, decimals);

          const tokenId = isNative
            ? `NATIVE-${getBlockchainFromWalletId(wallet.circle_data?.circle_wallet_id || '')}`
            : balance.token.id;

          // Calculate change since last fetch
          const previousAmount = currentBalances[tokenId] || previousBalancesRef.current[tokenId];
          const change =
            previousAmount !== undefined ? amountInDecimal - previousAmount : undefined;
          const changePercent =
            previousAmount && previousAmount > 0 && change !== undefined
              ? (change / previousAmount) * 100
              : undefined;

          return {
            tokenId,
            symbol,
            amount: rawAmount,
            amountInDecimal,
            decimals,
            isNative,
            tokenAddress: !isNative ? balance.token.address : undefined,
            previousAmount,
            change,
            changePercent,
            usdValue: balance.token?.usdValue,
          };
        });

        // Sort tokens: USDC first, then by value (highest to lowest)
        tokens.sort((a, b) => {
          if (a.symbol.toLowerCase() === 'usdc') return -1;
          if (b.symbol.toLowerCase() === 'usdc') return 1;
          return b.amountInDecimal - a.amountInDecimal;
        });

        // Calculate total USD value if available
        const totalValue = '0.00';
        // TODO: Implement total USD value calculation if the API provides it

        // Update state with new data
        setBalanceData({
          tokens,
          totalValue,
          lastUpdated: new Date(),
        });

        // Store current balances for future change calculation
        const newBalanceMap = tokens.reduce(
          (acc, token) => {
            acc[token.tokenId] = token.amountInDecimal;
            return acc;
          },
          {} as Record<string, number>
        );
        previousBalancesRef.current = newBalanceMap;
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

  // Determine appropriate number of decimal places based on token and amount
  const getDisplayDecimals = (symbol: string, amount: number): number => {
    const isStablecoin =
      symbol.toLowerCase() === 'usdc' ||
      symbol.toLowerCase() === 'usdt' ||
      symbol.toLowerCase() === 'dai';

    if (isStablecoin) return 2; // $1.00 format for stablecoins

    // For small amounts of other tokens, show more decimals
    if (amount < 0.001) return 6;
    if (amount < 0.1) return 4;
    if (amount < 1) return 3;
    return 2; // Default for larger amounts
  };

  // Get native token symbol based on blockchain
  const getChainNativeSymbol = (wallet: WalletResponse): string => {
    if (!wallet.circle_data?.circle_wallet_id) return 'ETH';

    const blockchainId = getBlockchainFromWalletId(wallet.circle_data.circle_wallet_id);
    const blockchainInfo = getBlockchainInfo(blockchainId);

    return blockchainInfo?.symbol || 'ETH';
  };

  const handleRefresh = () => {
    setIsRefreshing(true);
    fetchBalances();
  };

  // Get block explorer URL for the wallet
  const getExplorerUrl = () => {
    if (!wallet.wallet_address || !wallet.circle_data?.circle_wallet_id) return '#';

    const blockchainId = getBlockchainFromWalletId(wallet.circle_data.circle_wallet_id);
    return getAddressExplorerUrl(blockchainId, wallet.wallet_address);
  };

  // Format the relative time since last update
  const getLastUpdatedText = () => {
    const now = new Date();
    const seconds = Math.floor((now.getTime() - balanceData.lastUpdated.getTime()) / 1000);

    if (seconds < 60) return `Updated ${seconds} seconds ago`;
    if (seconds < 3600) return `Updated ${Math.floor(seconds / 60)} minutes ago`;
    return `Updated ${Math.floor(seconds / 3600)} hours ago`;
  };

  // Render change indicator with appropriate styling
  const renderChangeIndicator = (token: TokenBalance) => {
    if (token.change === undefined) return null;

    const isPositive = token.change > 0;
    const isZero = token.change === 0;

    if (isZero) return null;

    const Icon = isPositive ? TrendingUp : TrendingDown;
    const className = isPositive
      ? 'text-green-500 dark:text-green-400'
      : 'text-red-500 dark:text-red-400';

    return (
      <div className={`flex items-center gap-1 text-xs ${className}`}>
        <Icon className="h-3 w-3" />
        <span>
          {isPositive ? '+' : ''}
          {token.change.toFixed(getDisplayDecimals(token.symbol, Math.abs(token.change)))}
          {token.changePercent !== undefined &&
            ` (${isPositive ? '+' : ''}${token.changePercent.toFixed(1)}%)`}
        </span>
      </div>
    );
  };

  useEffect(() => {
    fetchBalances();

    // Set up periodic refresh (every 30 seconds)
    const intervalId = setInterval(() => {
      fetchBalances();
    }, 30000);

    return () => clearInterval(intervalId);
  }, [wallet.circle_data?.circle_wallet_id]);

  return (
    <Card className="overflow-hidden">
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <div>
          <CardTitle className="text-lg">Wallet Balances</CardTitle>
          {!isLoading && !error && <CardDescription>{getLastUpdatedText()}</CardDescription>}
        </div>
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
          <div className="space-y-4">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            {isRefreshing && (
              <div className="pt-2">
                <Progress value={45} className="h-1" />
              </div>
            )}
          </div>
        ) : error ? (
          <div className="space-y-4">
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
            <Button variant="outline" size="sm" onClick={handleRefresh} className="w-full">
              Try Again
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            {balanceData.tokens.length === 0 ? (
              <div className="text-center py-6">
                <p className="text-muted-foreground mb-2">No tokens found in this wallet</p>
                <Button variant="outline" size="sm" onClick={handleRefresh}>
                  Refresh
                </Button>
              </div>
            ) : (
              <div className="divide-y">
                {balanceData.tokens.map((token) => (
                  <div key={token.tokenId} className="py-3 first:pt-0 last:pb-0">
                    <div className="flex justify-between items-center">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-medium">{token.symbol}</span>
                          {token.isNative && (
                            <span className="text-xs bg-secondary text-secondary-foreground px-1.5 py-0.5 rounded">
                              Native
                            </span>
                          )}
                        </div>
                        {token.tokenAddress && (
                          <div className="text-xs text-muted-foreground mt-0.5">
                            {formatAddress(token.tokenAddress, 4, 4)}
                          </div>
                        )}
                      </div>
                      <div className="text-right">
                        <div className="font-semibold">
                          {token.amountInDecimal.toFixed(
                            getDisplayDecimals(token.symbol, token.amountInDecimal)
                          )}{' '}
                          {token.symbol}
                        </div>
                        {renderChangeIndicator(token)}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
