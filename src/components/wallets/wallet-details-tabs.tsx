'use client';

import { useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { CircleWalletBalances } from '@/components/wallets/circle-wallet-balances';
import { CircleWalletRecovery } from '@/components/wallets/circle-wallet-recovery';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  CardFooter,
} from '@/components/ui/card';
import {
  Wallet,
  KeyRound,
  AlertTriangle,
  RefreshCw,
  Coins,
  History,
  Settings,
  ExternalLink,
  ShieldCheck,
} from 'lucide-react';
import { WalletResponse } from '@/types/api';
import { CreateTransactionDialog } from '@/components/transactions/create-transaction-dialog';
import { CircleWalletTransaction } from './circle-wallet-transaction';
import { CircleWalletHistory } from './circle-wallet-history';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/components/ui/use-toast';
import { formatAddress } from '@/lib/circle-constants';
import { useRouter } from 'next/navigation';

interface WalletDetailsTabsProps {
  wallet: WalletResponse;
}

export function WalletDetailsTabs({ wallet }: WalletDetailsTabsProps) {
  const [isCreateTransactionOpen, setIsCreateTransactionOpen] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState('overview');
  const { toast } = useToast();
  const router = useRouter();

  // Check if this is a Circle wallet
  const isCircleWallet = wallet.wallet_type === 'circle_wallet' || Boolean(wallet.circle_data);

  const handleRefreshWalletData = () => {
    setIsRefreshing(true);
    // Show toast for feedback
    toast({
      title: 'Refreshing wallet data',
      description: 'Please wait while we update your wallet information.',
    });

    // Simulate a delay for better UX
    setTimeout(() => {
      window.location.reload();
    }, 1500);
  };

  // Handle tab change
  const handleTabChange = (tab: string) => {
    setActiveTab(tab);
  };

  // Get Explorer URL for the wallet address
  const getCircleExplorerUrl = () => {
    if (!isCircleWallet || !wallet.circle_data?.chain_id) return '#';

    // For Circle Explorer URL we need to handle it differently from blockchain explorers
    const isTestnet = wallet.circle_data.chain_id !== 1 && wallet.circle_data.chain_id !== 137;
    return `https://${isTestnet ? 'testnet.' : ''}explorer.circle.com/address/${wallet.wallet_address}`;
  };

  // Render the wallet status badge
  const renderStatusBadge = () => {
    if (!isCircleWallet || !wallet.circle_data?.state) return null;

    const state = wallet.circle_data.state.toLowerCase();

    switch (state) {
      case 'active':
        return (
          <Badge
            variant="outline"
            className="bg-green-50 text-green-700 border-green-200 dark:bg-green-900/20 dark:text-green-400 dark:border-green-800"
          >
            Active
          </Badge>
        );
      case 'pending':
        return (
          <Badge
            variant="outline"
            className="bg-yellow-50 text-yellow-700 border-yellow-200 dark:bg-yellow-900/20 dark:text-yellow-400 dark:border-yellow-800"
          >
            Pending
          </Badge>
        );
      default:
        return <Badge variant="outline">{wallet.circle_data.state}</Badge>;
    }
  };

  // Get a human-readable blockchain name
  const getBlockchainName = () => {
    if (!isCircleWallet) return wallet.network_type || 'Unknown';

    const chainId = wallet.circle_data?.chain_id;

    // Map chainId to blockchain name
    switch (chainId) {
      case 1:
        return 'Ethereum Mainnet';
      case 11155111:
        return 'Ethereum Sepolia';
      case 137:
        return 'Polygon Mainnet';
      case 80001:
        return 'Polygon Mumbai';
      case 42161:
        return 'Arbitrum One';
      case 421614:
        return 'Arbitrum Sepolia';
      case 8453:
        return 'Base Mainnet';
      case 84532:
        return 'Base Sepolia';
      default:
        return `Chain ID: ${chainId}`;
    }
  };

  return (
    <div className="space-y-6">
      {/* Wallet Summary Card */}
      <Card>
        <CardHeader className="pb-2">
          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-2">
            <div className="flex items-center gap-2">
              <CardTitle className="text-xl">{wallet.nickname || 'Unnamed Wallet'}</CardTitle>
              {renderStatusBadge()}
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                className="h-8"
                onClick={handleRefreshWalletData}
                disabled={isRefreshing}
              >
                <RefreshCw className={`h-4 w-4 mr-2 ${isRefreshing ? 'animate-spin' : ''}`} />
                Refresh
              </Button>
              {isCircleWallet && (
                <Button
                  variant="outline"
                  size="sm"
                  className="h-8"
                  onClick={() => window.open(getCircleExplorerUrl(), '_blank')}
                >
                  <ExternalLink className="h-4 w-4 mr-2" />
                  Explorer
                </Button>
              )}
            </div>
          </div>
          <CardDescription>{getBlockchainName()}</CardDescription>
        </CardHeader>
        <CardContent className="pb-3">
          <div className="flex flex-wrap items-center gap-x-8 gap-y-4">
            <div>
              <div className="text-sm text-muted-foreground mb-1">Wallet Address</div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-sm">
                  {formatAddress(wallet.wallet_address, 6, 4)}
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
                    className="h-3.5 w-3.5"
                  >
                    <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                  </svg>
                </Button>
              </div>
            </div>

            <div>
              <div className="text-sm text-muted-foreground mb-1">Type</div>
              <div className="flex items-center gap-1">
                {isCircleWallet ? (
                  <>
                    <ShieldCheck className="h-4 w-4 text-primary" />
                    <span>Circle Wallet</span>
                  </>
                ) : (
                  <>
                    <Wallet className="h-4 w-4" />
                    <span>Standard Wallet</span>
                  </>
                )}
              </div>
            </div>

            {isCircleWallet && wallet.circle_data?.chain_id && (
              <div>
                <div className="text-sm text-muted-foreground mb-1">Chain ID</div>
                <div>{wallet.circle_data.chain_id}</div>
              </div>
            )}

            {wallet.is_primary && (
              <div>
                <div className="text-sm text-muted-foreground mb-1">Primary</div>
                <Badge variant="secondary">Primary Wallet</Badge>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Wallet Actions - Quick access buttons */}
      {isCircleWallet && (
        <div className="flex flex-wrap gap-2">
          <Button className="gap-2" onClick={() => setIsCreateTransactionOpen(true)}>
            <Coins className="h-4 w-4" />
            Send USDC
          </Button>
          <Button variant="outline" className="gap-2" onClick={() => setActiveTab('transactions')}>
            <History className="h-4 w-4" />
            View Transactions
          </Button>
        </div>
      )}

      {/* Tabs */}
      <Tabs
        defaultValue="overview"
        value={activeTab}
        onValueChange={handleTabChange}
        className="space-y-4"
      >
        <TabsList className="grid w-full grid-cols-3 lg:w-auto">
          <TabsTrigger value="overview" className="flex items-center gap-2">
            <Coins className="h-4 w-4 hidden sm:block" />
            Overview
          </TabsTrigger>
          <TabsTrigger value="transactions" className="flex items-center gap-2">
            <History className="h-4 w-4 hidden sm:block" />
            Transactions
          </TabsTrigger>
          <TabsTrigger value="settings" className="flex items-center gap-2">
            <Settings className="h-4 w-4 hidden sm:block" />
            Settings
          </TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="space-y-6">
          {isCircleWallet ? (
            <CircleWalletBalances wallet={wallet} />
          ) : (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Standard Wallet</CardTitle>
                <CardDescription>
                  Balance information is not available for standard wallets
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="rounded-md border p-6 text-center">
                  <div className="flex flex-col items-center justify-center gap-2">
                    <Wallet className="h-8 w-8 text-muted-foreground" />
                    <p className="text-sm text-muted-foreground">
                      This is a standard wallet that is not managed by Circle.
                      <br />
                      Balance and transaction data are not available.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Wallet Details</CardTitle>
              <CardDescription>View and manage your wallet information</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <h3 className="font-medium">Wallet Information</h3>
                  <div className="text-sm text-muted-foreground space-y-1">
                    <p>
                      <span className="font-medium">Address:</span>{' '}
                      {formatAddress(wallet.wallet_address, 8, 6)}
                    </p>
                    <p>
                      <span className="font-medium">Network:</span> {getBlockchainName()}
                    </p>
                    {wallet.nickname && (
                      <p>
                        <span className="font-medium">Nickname:</span> {wallet.nickname}
                      </p>
                    )}
                    {wallet.is_primary && (
                      <p>
                        <span className="font-medium">Status:</span> Primary Wallet
                      </p>
                    )}
                    {wallet.created_at && (
                      <p>
                        <span className="font-medium">Created:</span>{' '}
                        {new Date(wallet.created_at * 1000).toLocaleDateString()}
                      </p>
                    )}
                  </div>
                </div>

                {isCircleWallet && (
                  <div className="space-y-2">
                    <h3 className="font-medium">Security Information</h3>
                    <div className="text-sm text-muted-foreground space-y-1">
                      <p>
                        <span className="font-medium">PIN Protected:</span> Yes
                      </p>
                      <p>
                        <span className="font-medium">State:</span>{' '}
                        {wallet.circle_data?.state || 'Unknown'}
                      </p>
                      {wallet.circle_data?.chain_id && (
                        <p>
                          <span className="font-medium">Chain ID:</span>{' '}
                          {wallet.circle_data.chain_id}
                        </p>
                      )}
                      {wallet.circle_data?.circle_wallet_id && (
                        <p>
                          <span className="font-medium">Circle ID:</span>{' '}
                          {wallet.circle_data.circle_wallet_id.split(':')[1]?.substring(0, 10)}...
                        </p>
                      )}
                    </div>
                  </div>
                )}
              </div>

              <div className="flex flex-col sm:flex-row gap-2 pt-4">
                {isCircleWallet ? (
                  <>
                    <Button
                      className="gap-2"
                      onClick={() => {
                        window.open(getCircleExplorerUrl(), '_blank');
                      }}
                    >
                      <Wallet className="h-4 w-4" />
                      View on Circle Explorer
                    </Button>
                  </>
                ) : (
                  <Button className="gap-2" disabled>
                    <Wallet className="h-4 w-4" />
                    Standard Wallet
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Transactions Tab */}
        <TabsContent value="transactions" className="space-y-6">
          {isCircleWallet ? (
            <>
              <CircleWalletTransaction wallet={wallet} onSuccess={handleRefreshWalletData} />
              <CircleWalletHistory wallet={wallet} onRefresh={handleRefreshWalletData} />
            </>
          ) : (
            <Card>
              <CardHeader>
                <CardTitle>Transactions</CardTitle>
                <CardDescription>View and manage your wallet transactions</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="rounded-md border p-8 text-center">
                  <AlertTriangle className="h-8 w-8 text-yellow-500 mx-auto mb-2" />
                  <p className="text-muted-foreground">
                    Transaction history is not available for standard wallets
                  </p>
                  <p className="text-xs text-muted-foreground mt-2">
                    Create a Circle wallet to access transaction features
                  </p>
                </div>
              </CardContent>
              <CardFooter>
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={() => router.push('/wallets?action=create-circle')}
                >
                  Create Circle Wallet
                </Button>
              </CardFooter>
            </Card>
          )}
        </TabsContent>

        {/* Settings Tab */}
        <TabsContent value="settings" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Wallet Settings</CardTitle>
              <CardDescription>Configure your wallet preferences</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <h3 className="font-medium text-base">General Settings</h3>
                <div className="grid grid-cols-2 gap-4">
                  <Button variant="outline" disabled={!wallet.is_primary} className="justify-start">
                    {wallet.is_primary ? 'Primary Wallet' : 'Set as Primary'}
                  </Button>
                  <Button variant="outline" className="justify-start">
                    Update Nickname
                  </Button>
                </div>
              </div>

              {isCircleWallet && (
                <div className="space-y-4">
                  <h3 className="font-medium text-base">Security Settings</h3>
                  <div className="grid grid-cols-1 gap-4">
                    <Card className="border-amber-200 bg-amber-50 dark:border-amber-800 dark:bg-amber-950/20">
                      <CardHeader className="pb-2">
                        <CardTitle className="text-sm flex items-center gap-1 text-amber-800 dark:text-amber-400">
                          <AlertTriangle className="h-4 w-4" />
                          Wallet Security
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="text-xs text-amber-800 dark:text-amber-400">
                        <p>
                          Your Circle wallet is protected by a PIN. If you forget your PIN, you can
                          recover access by answering your security questions.
                        </p>
                      </CardContent>
                    </Card>

                    <div className="grid grid-cols-2 gap-4">
                      <Button variant="outline" className="gap-2 justify-start">
                        <KeyRound className="h-4 w-4" />
                        Update PIN
                      </Button>
                      <CircleWalletRecovery wallet={wallet} />
                    </div>
                  </div>
                </div>
              )}

              <div className="pt-4">
                <Button variant="destructive" className="w-full gap-2">
                  <AlertTriangle className="h-4 w-4" />
                  Remove Wallet
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Transaction Dialog */}
        {isCircleWallet && (
          <CreateTransactionDialog
            open={isCreateTransactionOpen}
            onOpenChange={setIsCreateTransactionOpen}
            wallet={wallet}
          />
        )}
      </Tabs>
    </div>
  );
}
