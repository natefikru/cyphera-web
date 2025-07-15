'use client';

import { useState, useEffect, useMemo, Suspense } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { DeleteWalletButton } from '@/components/wallets/delete-wallet-button';
import { Badge } from '@/components/ui/badge';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Button } from '@/components/ui/button';
import type { WalletResponse } from '@/types/wallet';
import Link from 'next/link';
import { generateExplorerLink } from '@/lib/utils/explorers';
import { NetworkWithTokensResponse } from '@/types/network';
import dynamic from 'next/dynamic';

// Dynamically import lucide icon
const ExternalLink = dynamic(
  () => import('lucide-react').then((mod) => ({ default: mod.ExternalLink })),
  {
    loading: () => <div className="h-4 w-4 bg-muted animate-pulse rounded" />,
    ssr: false,
  }
);

interface WalletListProps {
  initialWallets: WalletResponse[];
  networks: NetworkWithTokensResponse[];
}

/**
 * WalletList component
 * Displays a list of added wallets with their details and actions using dynamic network data.
 */
export function WalletList({ initialWallets, networks: initialNetworks }: WalletListProps) {
  const [wallets, setWallets] = useState<WalletResponse[]>(initialWallets);

  useEffect(() => {
    setWallets(initialWallets);
  }, [initialWallets]);

  // Memoize the networks map for performance
  const networksMap = useMemo(() => {
    return initialNetworks.reduce<Record<string, NetworkWithTokensResponse>>((acc, network) => {
      acc[network.network.id] = network;
      return acc;
    }, {});
  }, [initialNetworks]);

  const handleWalletDeleted = (deletedWalletId: string) => {
    setWallets((currentWallets) =>
      currentWallets.filter((wallet) => wallet.id !== deletedWalletId)
    );
  };

  // Check if a wallet is a Circle wallet
  const isCircleWallet = (wallet: WalletResponse): boolean => {
    return wallet.wallet_type === 'circle_wallet' || !!wallet.circle_data;
  };

  return (
    <Card>
      <CardHeader>
        <div>
          <CardTitle>Wallets</CardTitle>
          <CardDescription>Manage your wallets</CardDescription>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {wallets.length === 0 ? (
            <div className="p-4 text-center text-muted-foreground">
              No wallets added yet. Click the + button above to add a wallet
            </div>
          ) : (
            wallets.map((wallet) => {
              // Get network info from the map using wallet.network_id
              const network = wallet.network_id ? networksMap[wallet.network_id] : null;
              // Generate explorer link using the utility function and network's chain_id
              const explorerLink = generateExplorerLink(
                initialNetworks,
                network?.network.chain_id,
                'address',
                wallet.wallet_address
              );
              const networkName = network?.network.name || 'Unknown Network';
              const isTestnet = network?.network.is_testnet || false;

              return (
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
                      {/* Use the generated explorerLink */}
                      {explorerLink && (
                        <TooltipProvider>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <a
                                href={explorerLink} // Use generated link
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-blue-500 hover:text-blue-700"
                              >
                                <Suspense
                                  fallback={
                                    <div className="h-4 w-4 bg-muted animate-pulse rounded" />
                                  }
                                >
                                  <ExternalLink className="h-4 w-4" />
                                </Suspense>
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
                      {wallet.ens && `ENS: ${wallet.ens}`}
                      {wallet.last_used_at &&
                        `${wallet.ens ? ' • ' : ''}Last used: ${new Date(wallet.last_used_at * 1000).toLocaleDateString()}`}
                      {/* Display network name directly */}
                      {(wallet.ens || wallet.last_used_at) && networkName !== 'Unknown Network'
                        ? ' • '
                        : ''}
                      Blockchain: {networkName}
                      {/* Display Testnet badge based on network data */}
                      {isTestnet && (
                        <span className="ml-1 text-xs bg-secondary text-secondary-foreground px-2 py-0.5 rounded-full">
                          Testnet
                        </span>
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
              );
            })
          )}
        </div>
      </CardContent>
    </Card>
  );
}
