'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/components/ui/use-toast';
import { CircleAPI } from '@/services/cyphera-api/circle';
import { WalletResponse } from '@/types/api';
import { Shield, ExternalLink, ArrowLeftIcon, ArrowUpRight, ArrowDownLeft } from 'lucide-react';

interface CircleWalletDetailViewProps {
  walletId: string;
  initialWallet: WalletResponse;
}

interface WalletBalance {
  walletId: string;
  address: string;
  balance: string;
  tokenSymbol: string;
  updatedAt: number;
}

/**
 * CircleWalletDetailView component
 * Displays detailed information about a Circle wallet
 * Provides actions like deposit and send
 */
export function CircleWalletDetailView({ walletId, initialWallet }: CircleWalletDetailViewProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [wallet] = useState<WalletResponse>(initialWallet);
  const [balance, setBalance] = useState<WalletBalance | null>(null);
  const [isLoadingBalance, setIsLoadingBalance] = useState(true);

  // Get Circle wallet ID from metadata
  const circleWalletId = wallet.metadata?.circleWalletID as string | undefined;

  // Fetch wallet balance
  useEffect(() => {
    const fetchBalance = async () => {
      if (!circleWalletId) {
        setIsLoadingBalance(false);
        return;
      }

      setIsLoadingBalance(true);

      try {
        const circleAPI = new CircleAPI();
        const balanceData = await circleAPI.getWalletBalance(circleWalletId);
        setBalance(balanceData);
      } catch (error) {
        console.error('Failed to fetch wallet balance:', error);
        toast({
          title: 'Error',
          description: 'Failed to fetch wallet balance',
          variant: 'destructive',
        });
      } finally {
        setIsLoadingBalance(false);
      }
    };

    fetchBalance();
  }, [circleWalletId, toast]);

  // Handle deposit
  const handleDeposit = () => {
    router.push(`/wallets/${walletId}/deposit`);
  };

  // Handle send
  const handleSend = () => {
    router.push(`/wallets/${walletId}/send`);
  };

  // Get chain name based on chainID
  const getChainName = (chainId?: number) => {
    if (!chainId) return 'Unknown';

    // Map Chain IDs to names - extend as needed
    const chainNames: Record<number, string> = {
      1: 'Ethereum Mainnet',
      5: 'Goerli Testnet',
      11155111: 'Sepolia Testnet',
      137: 'Polygon',
      80001: 'Mumbai Testnet',
      // Add more chains as needed
    };

    return chainNames[chainId] || `Chain ID: ${chainId}`;
  };

  return (
    <div className="space-y-6">
      {/* Top navigation */}
      <div className="flex items-center justify-between">
        <Button variant="outline" onClick={() => router.back()} className="flex items-center gap-2">
          <ArrowLeftIcon className="h-4 w-4" />
          Back to Wallets
        </Button>

        <div className="flex items-center gap-2">
          <Button variant="outline" className="flex items-center gap-2" onClick={handleDeposit}>
            <ArrowDownLeft className="h-4 w-4" />
            Deposit
          </Button>

          <Button variant="default" className="flex items-center gap-2" onClick={handleSend}>
            <ArrowUpRight className="h-4 w-4" />
            Send
          </Button>
        </div>
      </div>

      {/* Main wallet card */}
      <Card className="border-2">
        <CardHeader className="pb-2">
          <div className="flex justify-between items-start">
            <div>
              <CardTitle className="text-xl flex items-center gap-2">
                {wallet.nickname || 'Circle Wallet'}
                <span className="inline-flex items-center gap-1 bg-emerald-100 text-emerald-800 text-xs px-2 py-1 rounded-full dark:bg-emerald-900 dark:text-emerald-200">
                  <Shield className="h-3 w-3" />
                  Circle
                </span>
              </CardTitle>
              <CardDescription>
                {wallet.wallet_address}
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(wallet.wallet_address);
                    toast({ description: 'Address copied to clipboard' });
                  }}
                  className="ml-2 text-xs text-blue-500 hover:text-blue-700"
                >
                  Copy
                </button>
              </CardDescription>
            </div>
          </div>
        </CardHeader>

        <CardContent className="pt-0">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-4">
            {/* Balance display */}
            <div className="rounded-lg bg-slate-50 dark:bg-slate-800 p-4">
              <h3 className="text-sm font-medium text-muted-foreground mb-1">Balance</h3>

              {isLoadingBalance ? (
                <Skeleton className="h-9 w-32" />
              ) : balance ? (
                <p className="text-2xl font-bold">
                  {balance.balance} {balance.tokenSymbol}
                </p>
              ) : (
                <p className="text-muted-foreground">No balance information available</p>
              )}

              {!isLoadingBalance && balance && (
                <p className="text-xs text-muted-foreground mt-1">
                  Last updated: {new Date(balance.updatedAt * 1000).toLocaleString()}
                </p>
              )}
            </div>

            {/* Blockchain information */}
            <div className="rounded-lg bg-slate-50 dark:bg-slate-800 p-4">
              <h3 className="text-sm font-medium text-muted-foreground mb-1">Network</h3>
              <p className="font-medium">{getChainName(wallet.metadata?.chainID as number)}</p>

              <div className="mt-2">
                <a
                  href={`https://sepolia.etherscan.io/address/${wallet.wallet_address}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs inline-flex items-center gap-1 text-blue-500 hover:text-blue-700"
                >
                  <ExternalLink className="h-3 w-3" />
                  View on Explorer
                </a>
              </div>
            </div>
          </div>
        </CardContent>

        <CardFooter className="border-t pt-4 flex justify-between">
          <div className="text-sm text-muted-foreground">
            Created: {new Date(wallet.created_at * 1000).toLocaleDateString()}
          </div>

          <div className="text-sm flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
            <Shield className="h-3 w-3" />
            Gasless transactions
          </div>
        </CardFooter>
      </Card>

      {/* Tabs for additional information */}
      <Tabs defaultValue="tokens" className="mt-6">
        <TabsList>
          <TabsTrigger value="tokens">Tokens</TabsTrigger>
          <TabsTrigger value="transactions">Transactions</TabsTrigger>
          <TabsTrigger value="settings">Settings</TabsTrigger>
        </TabsList>

        <TabsContent value="tokens" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Token Balances</CardTitle>
              <CardDescription>View all tokens held in this wallet</CardDescription>
            </CardHeader>
            <CardContent>
              {isLoadingBalance ? (
                <div className="space-y-2">
                  <Skeleton className="h-12 w-full" />
                  <Skeleton className="h-12 w-full" />
                </div>
              ) : balance ? (
                <div className="rounded-lg border p-4">
                  <div className="flex justify-between items-center">
                    <div className="flex items-center gap-2">
                      <div className="h-8 w-8 bg-slate-100 dark:bg-slate-800 rounded-full flex items-center justify-center">
                        <span className="text-xs font-medium">{balance.tokenSymbol.charAt(0)}</span>
                      </div>
                      <div>
                        <p className="font-medium">{balance.tokenSymbol}</p>
                        <p className="text-xs text-muted-foreground">ERC-20</p>
                      </div>
                    </div>
                    <p className="font-bold">{balance.balance}</p>
                  </div>
                </div>
              ) : (
                <p className="text-muted-foreground p-4 text-center">
                  No tokens found in this wallet
                </p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="transactions" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Transaction History</CardTitle>
              <CardDescription>Recent transactions for this wallet</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground p-4 text-center">
                Transaction history is not available in this version
              </p>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="settings" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Wallet Settings</CardTitle>
              <CardDescription>Manage your wallet settings</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground mb-4">
                Circle wallets are managed through the Circle SDK for security.
              </p>
              <Button
                variant="destructive"
                onClick={() => {
                  toast({
                    title: 'Not Implemented',
                    description: 'This feature is not available in the current version',
                  });
                }}
              >
                Reset PIN
              </Button>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
