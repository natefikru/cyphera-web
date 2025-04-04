'use client';

import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { DeleteWalletButton } from '@/components/wallets/delete-wallet-button';
import { Badge } from '@/components/ui/badge';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { ExternalLink, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { getAPI } from '@/lib/api-instance';
import { useToast } from '@/components/ui/use-toast';
import type { WalletResponse } from '@/types/api';
import Link from 'next/link';

// Mapping of blockchain IDs to readable names and explorer URLs
const BLOCKCHAIN_INFO: Record<string, { name: string; explorer: string; testnet?: boolean }> = {
  'MATIC-AMOY': {
    name: 'Polygon Amoy',
    explorer: 'https://amoy.polygonscan.com/address/',
    testnet: true,
  },
  'ETH-SEPOLIA': {
    name: 'Ethereum Sepolia',
    explorer: 'https://sepolia.etherscan.io/address/',
    testnet: true,
  },
  'ARB-SEPOLIA': {
    name: 'Arbitrum Sepolia',
    explorer: 'https://sepolia.arbiscan.io/address/',
    testnet: true,
  },
  'BASE-SEPOLIA': {
    name: 'Base Sepolia',
    explorer: 'https://sepolia.basescan.org/address/',
    testnet: true,
  },
};

interface WalletListProps {
  initialWallets: WalletResponse[];
}

/**
 * WalletList component
 * Displays a list of connected wallets with their details and actions
 */
export function WalletList({ initialWallets }: WalletListProps) {
  const [wallets, setWallets] = useState<WalletResponse[]>(initialWallets);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const { toast } = useToast();

  const handleWalletDeleted = (deletedWalletId: string) => {
    setWallets((currentWallets) =>
      currentWallets.filter((wallet) => wallet.id !== deletedWalletId)
    );
  };

  // Check if a wallet is a Circle wallet
  const isCircleWallet = (wallet: WalletResponse): boolean => {
    return wallet.wallet_type === 'circle_wallet' || !!wallet.circle_data;
  };

  // Get blockchain name for a Circle wallet
  const getBlockchainName = (wallet: WalletResponse): string | null => {
    if (!wallet.circle_data) return null;

    // Try to get from our predefined mappings first
    const chainId = wallet.circle_data.chain_id;
    // Map chain ID to blockchain identifier if needed
    let blockchainId = '';

    // Determine blockchain by chain ID
    switch (chainId) {
      case 11155111: // Sepolia
        blockchainId = 'ETH-SEPOLIA';
        break;
      case 80002: // Amoy
        blockchainId = 'MATIC-AMOY';
        break;
      case 421614: // Arbitrum Sepolia
        blockchainId = 'ARB-SEPOLIA';
        break;
      case 84532: // Base Sepolia
        blockchainId = 'BASE-SEPOLIA';
        break;
      default:
        return `Chain ID: ${chainId}`;
    }

    return BLOCKCHAIN_INFO[blockchainId]?.name || blockchainId;
  };

  // Get explorer URL for a wallet
  const getExplorerUrl = (wallet: WalletResponse): string | null => {
    if (!wallet.circle_data) return null;

    const chainId = wallet.circle_data.chain_id;
    let blockchainId = '';

    // Determine blockchain by chain ID
    switch (chainId) {
      case 11155111: // Sepolia
        blockchainId = 'ETH-SEPOLIA';
        break;
      case 80002: // Amoy
        blockchainId = 'MATIC-AMOY';
        break;
      case 421614: // Arbitrum Sepolia
        blockchainId = 'ARB-SEPOLIA';
        break;
      case 84532: // Base Sepolia
        blockchainId = 'BASE-SEPOLIA';
        break;
      default:
        return null;
    }

    return BLOCKCHAIN_INFO[blockchainId]?.explorer
      ? `${BLOCKCHAIN_INFO[blockchainId].explorer}${wallet.wallet_address}`
      : null;
  };

  // Check if blockchain is a testnet
  const isTestnet = (wallet: WalletResponse): boolean => {
    if (!wallet.circle_data) return false;

    const chainId = wallet.circle_data.chain_id;
    let blockchainId = '';

    // All these test chains are testnets
    switch (chainId) {
      case 11155111: // Sepolia
        blockchainId = 'ETH-SEPOLIA';
        break;
      case 80002: // Amoy
        blockchainId = 'MATIC-AMOY';
        break;
      case 421614: // Arbitrum Sepolia
        blockchainId = 'ARB-SEPOLIA';
        break;
      case 84532: // Base Sepolia
        blockchainId = 'BASE-SEPOLIA';
        break;
      default:
        return false;
    }

    return !!BLOCKCHAIN_INFO[blockchainId]?.testnet;
  };

  // Refresh the wallet list
  const refreshWallets = async () => {
    setIsRefreshing(true);
    try {
      const api = await getAPI();
      const refreshedWallets = await api.wallets.listWallets();
      setWallets(refreshedWallets);
      toast({
        title: 'Wallets Refreshed',
        description: `Found ${refreshedWallets.length} wallets (${refreshedWallets.filter(isCircleWallet).length} Circle wallets)`,
      });
    } catch (error) {
      console.error('Error refreshing wallets:', error);
      toast({
        title: 'Refresh Failed',
        description: 'There was an error refreshing your wallets',
        variant: 'destructive',
      });
    } finally {
      setIsRefreshing(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Connected Wallets</CardTitle>
            <CardDescription>Manage your connected wallets</CardDescription>
          </div>
          <Button
            variant="outline"
            size="sm"
            className="h-8 w-8 p-0"
            onClick={refreshWallets}
            disabled={isRefreshing}
          >
            <RefreshCw className="h-4 w-4" />
            <span className="sr-only">Refresh wallets</span>
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {wallets.length === 0 ? (
            <div className="p-4 text-center text-muted-foreground">
              No wallets connected yet. Use the wallet actions above to add a wallet.
            </div>
          ) : (
            wallets.map((wallet) => (
              <div
                key={wallet.id}
                className="flex items-center justify-between p-4 border rounded-lg"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <p className="font-medium">
                      {wallet.nickname || 'Unnamed Wallet'}
                      {wallet.is_primary && (
                        <span className="ml-2 text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded dark:bg-blue-900 dark:text-blue-200">
                          Primary
                        </span>
                      )}

                      {/* Show Circle wallet badge if applicable */}
                      {isCircleWallet(wallet) && (
                        <Badge variant="outline" className="ml-2">
                          Circle
                        </Badge>
                      )}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <code className="text-sm bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded">
                      {wallet.wallet_address}
                    </code>

                    {/* Add explorer link for Circle wallets */}
                    {isCircleWallet(wallet) && (
                      <TooltipProvider>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <a
                              href={getExplorerUrl(wallet) || '#'}
                              target="_blank"
                              rel="noopener noreferrer"
                              className={`text-blue-500 hover:text-blue-700 ${!getExplorerUrl(wallet) ? 'pointer-events-none opacity-50' : ''}`}
                            >
                              <ExternalLink className="h-4 w-4" />
                            </a>
                          </TooltipTrigger>
                          <TooltipContent>
                            <p>View on block explorer</p>
                          </TooltipContent>
                        </Tooltip>
                      </TooltipProvider>
                    )}
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {/* Standard wallet info */}
                    {wallet.ens && `ENS: ${wallet.ens}`}
                    {wallet.last_used_at &&
                      `${wallet.ens ? ' • ' : ''}Last used: ${new Date(wallet.last_used_at * 1000).toLocaleDateString()}`}

                    {/* Circle wallet specific info */}
                    {isCircleWallet(wallet) && (
                      <>
                        {getBlockchainName(wallet) && (
                          <>
                            {wallet.ens || wallet.last_used_at ? ' • ' : ''}
                            Blockchain: {getBlockchainName(wallet)}
                            {isTestnet(wallet) && (
                              <Badge variant="secondary" className="ml-1 text-xs">
                                Testnet
                              </Badge>
                            )}
                          </>
                        )}
                        {wallet.circle_data?.state && (
                          <>
                            {' • '}
                            Status: {wallet.circle_data.state}
                          </>
                        )}
                      </>
                    )}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Link href={`/wallets/${wallet.id}`}>
                    <Button variant="outline" size="sm">
                      View Details
                    </Button>
                  </Link>
                  <DeleteWalletButton
                    walletId={wallet.id}
                    onDeleted={() => handleWalletDeleted(wallet.id)}
                  />
                </div>
              </div>
            ))
          )}
        </div>
      </CardContent>
    </Card>
  );
}
