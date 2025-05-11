'use client';

import { useState, useMemo } from 'react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import { Plus, CircleIcon, WalletIcon } from 'lucide-react';
import { AddWalletDialog } from './connect-wallet-dialog';
import { CreateCircleWalletDialog } from './create-circle-wallet-dialog';
import { useRouter } from 'next/navigation';
import type { NetworkWithTokensResponse } from '@/types/network';

// Define props interface
interface WalletActionsProps {
  networks: NetworkWithTokensResponse[];
}

/**
 * WalletActions component
 *
 * Provides a dropdown menu for wallet management actions including:
 * - Connecting an existing wallet
 * - Creating a Circle wallet
 */
export function WalletActions({ networks }: WalletActionsProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [showConnectWallet, setShowConnectWallet] = useState(false);
  const [showCreateCircle, setShowCreateCircle] = useState(false);
  const router = useRouter();

  // Handle wallet creation callback
  const handleWalletCreated = async () => {
    router.refresh();
    setTimeout(() => {
      window.location.reload();
    }, 200);
  };

  // Filter networks for Circle compatibility
  const circleCompatibleNetworks = useMemo(() => {
    return networks.filter((network) => !!network.network.circle_network_type);
  }, [networks]);

  return (
    <div className="flex justify-end items-center">
      <DropdownMenu open={isOpen} onOpenChange={setIsOpen}>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" size="icon">
            <Plus className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuLabel>Add Wallet</DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            onClick={() => {
              setShowConnectWallet(true);
              setIsOpen(false);
            }}
            className="flex items-center cursor-pointer"
          >
            <WalletIcon className="mr-2 h-4 w-4" />
            Add Existing Wallet
          </DropdownMenuItem>
          <DropdownMenuItem
            onClick={() => {
              setShowCreateCircle(true);
              setIsOpen(false);
            }}
            className="flex items-center cursor-pointer"
          >
            <CircleIcon className="mr-2 h-4 w-4" />
            Create Circle Wallet
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Dialogs */}
      <AddWalletDialog
        isOpen={showConnectWallet}
        onOpenChange={setShowConnectWallet}
        onWalletCreated={handleWalletCreated}
        networks={networks}
      />

      <CreateCircleWalletDialog
        isOpen={showCreateCircle}
        onOpenChange={setShowCreateCircle}
        onWalletCreated={handleWalletCreated}
        networks={circleCompatibleNetworks}
      />
    </div>
  );
}
