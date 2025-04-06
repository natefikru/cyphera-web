'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { DeleteWalletButton } from '@/components/wallets/delete-wallet-button';
import { Badge } from '@/components/ui/badge';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { ExternalLink } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { WalletResponse, NetworkResponse } from '@/types/api';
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
  networks: NetworkResponse[];
}

/**
 * WalletList component
 * Displays a list of connected wallets with their details and actions
 */
export function WalletList({ initialWallets, networks: initialNetworks }: WalletListProps) {
  // Update local state when initialWallets changes
  const [wallets, setWallets] = useState<WalletResponse[]>(initialWallets);

  // Sync local state with initialWallets when it changes
  useEffect(() => {
    setWallets(initialWallets);
  }, [initialWallets]);

  // Create a networks lookup map from the provided networks
  const networksMap = initialNetworks.reduce<Record<string, NetworkResponse>>((acc, network) => {
    acc[network.id] = network;
    return acc;
  }, {});

  const handleWalletDeleted = (deletedWalletId: string) => {
    setWallets((currentWallets) =>
      currentWallets.filter((wallet) => wallet.id !== deletedWalletId)
    );
  };

  // Check if a wallet is a Circle wallet
  const isCircleWallet = (wallet: WalletResponse): boolean => {
    return wallet.wallet_type === 'circle_wallet' || !!wallet.circle_data;
  };

  // Get blockchain name for a wallet
  const getBlockchainName = (wallet: WalletResponse): string | null => {
    // First try to get the network name from the networks map
    if (wallet.network_id && networksMap[wallet.network_id]) {
      return networksMap[wallet.network_id].name;
    }

    // Fallback to Circle data if available
    if (wallet.circle_data) {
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
          return `Chain ID: ${chainId}`;
      }

      return BLOCKCHAIN_INFO[blockchainId]?.name || blockchainId;
    }

    // Default for addresses without network info
    if (wallet.wallet_address?.startsWith('0x')) {
      return 'Ethereum';
    }

    return null;
  };

  // Get explorer URL for a wallet
  const getExplorerUrl = (wallet: WalletResponse): string | null => {
    // Handle Circle wallets
    if (wallet.circle_data) {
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
    }

    // For non-Circle wallets, you could add handling here
    // For example, use Etherscan for Ethereum addresses
    if (wallet.wallet_address?.startsWith('0x')) {
      return `https://etherscan.io/address/${wallet.wallet_address}`;
    }

    return null;
  };

  // Check if blockchain is a testnet
  const isTestnet = (wallet: WalletResponse): boolean => {
    // Check from the networks data
    if (wallet.network_id && networksMap[wallet.network_id]) {
      return networksMap[wallet.network_id].is_testnet;
    }

    // Default to false if no network information is available
    return false;
  };

  return (
    <Card>
      <CardHeader>
        <div>
          <CardTitle>Connected Wallets</CardTitle>
          <CardDescription>Manage your connected wallets</CardDescription>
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
                    <div className="font-medium">
                      {wallet.nickname || 'Unnamed Wallet'}
                      {wallet.is_primary && (
                        <span className="ml-2 text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded dark:bg-blue-900 dark:text-blue-200">
                          Primary
                        </span>
                      )}

                      {/* Show Circle wallet badge if applicable */}
                      {isCircleWallet(wallet) && (
                        <Badge
                          variant="outline"
                          className="ml-2 bg-[#B4EFE8] text-[#00645A] border-[#B4EFE8]"
                        >
                          Circle Wallet
                        </Badge>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <code className="text-sm bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded">
                      {wallet.wallet_address}
                    </code>

                    {/* Explorer link for all wallets with an available explorer URL */}
                    {getExplorerUrl(wallet) && (
                      <TooltipProvider>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <a
                              href={getExplorerUrl(wallet) || '#'}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-blue-500 hover:text-blue-700"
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

                    {/* Blockchain info for all wallets */}
                    {getBlockchainName(wallet) && (
                      <>
                        {wallet.ens || wallet.last_used_at ? ' • ' : ''}
                        Blockchain: {getBlockchainName(wallet)}
                        {isTestnet(wallet) && (
                          <span className="ml-1 text-xs bg-secondary text-secondary-foreground px-2 py-0.5 rounded-full">
                            Testnet
                          </span>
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
                  {!isCircleWallet(wallet) && (
                    <DeleteWalletButton
                      walletId={wallet.id}
                      onDeleted={() => handleWalletDeleted(wallet.id)}
                    />
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </CardContent>
    </Card>
  );
}
