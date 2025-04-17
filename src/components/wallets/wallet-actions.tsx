'use client';

import { useState } from 'react';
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

/**
 * WalletActions component
 *
 * Provides a dropdown menu for wallet management actions including:
 * - Connecting an existing wallet
 * - Creating a Circle wallet
 */
export function WalletActions() {
  const [isOpen, setIsOpen] = useState(false);
  const [showConnectWallet, setShowConnectWallet] = useState(false);
  const [showCreateCircle, setShowCreateCircle] = useState(false);
  const router = useRouter();

  // Handle wallet creation callback
  const handleWalletCreated = async () => {
    // Force a complete refresh to show the new wallet
    router.refresh();

    // For a more forceful refresh, can also use window.location.reload
    setTimeout(() => {
      window.location.reload();
    }, 200);
  };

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
      />

      <CreateCircleWalletDialog
        isOpen={showCreateCircle}
        onOpenChange={setShowCreateCircle}
        onWalletCreated={handleWalletCreated}
      />
    </div>
  );
}
