'use client';

import { useState } from 'react';
// import { useRouter } from 'next/navigation';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/components/ui/use-toast';
import { useCircleWebSdk } from '@/providers/circle-web-provider';

interface CreateCircleWalletDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

// Define interfaces for Circle SDK responses
// interface CircleWalletResponse {
//   walletId: string;
//   address: string;
//   userId: string;
// }

/**
 * Dialog for creating a new Circle user-controlled wallet
 * Uses the Circle Web SDK for the PIN setup flow
 */
export function CreateCircleWalletDialog({ open, onOpenChange }: CreateCircleWalletDialogProps) {
  // const router = useRouter();
  const { toast } = useToast();
  const { client } = useCircleWebSdk();
  const [nickname, setNickname] = useState('');
  const [isCreating, setIsCreating] = useState(false);

  /**
   * Handle wallet creation process using Circle's SDK
   * This creates both a user and a wallet in one flow
   */
  const handleCreateWallet = async () => {
    if (!client) {
      toast({
        title: 'Error',
        description: 'Circle SDK not initialized',
        variant: 'destructive',
      });
      return;
    }

    try {
      setIsCreating(true);

      // Create a new user-controlled wallet using the appropriate SDK method
      // await new Promise<void>((resolve, reject) => {
      //   client.createWalletWithNewUser({
      //     blockchain: 'ETH-SEPOLIA',
      //     onSuccess: async (response: CircleWalletResponse) => {
      //       try {
      //         // Store wallet data in backend
      //         const response_backend = await fetch('/api/circle/wallets', {
      //           method: 'POST',
      //           headers: {
      //             'Content-Type': 'application/json',
      //           },
      //           body: JSON.stringify({
      //             circleWalletId: response.walletId,
      //             address: response.address,
      //             nickname,
      //             circleUserId: response.userId,
      //             chainId: 11155111, // Ethereum Sepolia testnet
      //             state: 'active',
      //             wallet_type: 'circle_wallet',
      //           }),
      //         });

      //         if (!response_backend.ok) {
      //           throw new Error('Failed to store wallet in backend');
      //         }

      //         // Show success message
      //         toast({
      //           title: 'Wallet Created',
      //           description: 'Your new wallet has been created successfully',
      //         });

      //         // Close dialog and refresh wallets list
      //         onOpenChange(false);
      //         router.refresh();
      //         resolve();
      //       } catch (error) {
      //         console.error('Error storing wallet data:', error);
      //         reject(error);
      //       }
      //     },
      //     onError: (error: Error) => {
      //       console.error('Wallet creation error:', error);
      //       reject(error);
      //     },
      //   });
      // });
    } catch (error) {
      console.error('Error in wallet creation process:', error);
      toast({
        title: 'Error',
        description: 'Wallet creation failed',
        variant: 'destructive',
      });
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Create Circle Wallet</DialogTitle>
          <DialogDescription>
            Create a new user-controlled wallet powered by Circle
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 py-4">
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="nickname" className="text-right">
              Nickname
            </Label>
            <Input
              id="nickname"
              className="col-span-3"
              placeholder="My Circle Wallet"
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isCreating}>
            Cancel
          </Button>
          <Button type="button" onClick={handleCreateWallet} disabled={isCreating}>
            {isCreating ? 'Creating...' : 'Create Wallet'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
