'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Plus } from 'lucide-react';
import { AddWalletDialog } from '@/components/wallets/connect-wallet-dialog';
import { CreateCircleWalletDialog } from '@/components/wallets/create-circle-wallet-dialog';

/**
 * WalletActions component
 * Provides UI for different wallet creation options
 */
export function WalletActions() {
  const router = useRouter();
  const [showCircleDialog, setShowCircleDialog] = useState(false);

  // Create a promise-returning refresh function
  const refreshWallets = async () => {
    router.refresh();
    return Promise.resolve();
  };

  return (
    <div className="flex gap-2">
      <AddWalletDialog onWalletCreated={refreshWallets} />
      <Button
        variant="outline"
        className="flex items-center gap-2"
        onClick={() => setShowCircleDialog(true)}
      >
        <Plus className="h-4 w-4" />
        Create Circle Wallet
      </Button>
      <CreateCircleWalletDialog open={showCircleDialog} onOpenChange={setShowCircleDialog} />
    </div>
  );
}
