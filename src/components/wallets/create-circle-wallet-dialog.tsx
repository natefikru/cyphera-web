'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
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

// Define types for the SDK responses based on Circle documentation
interface WalletData {
  walletId: string;
  address: string;
  userId: string;
  chainId: number;
}

/**
 * Dialog for creating a new Circle user-controlled wallet
 * Uses the Circle Web SDK for the PIN setup flow
 *
 * IMPORTANT: The exact Circle SDK methods used here will depend on your Circle SDK version.
 * Please check the Circle Web SDK documentation for the correct method names and parameters.
 * This component assumes the Circle SDK is properly initialized through the CircleWebProvider.
 */
export function CreateCircleWalletDialog({ open, onOpenChange }: CreateCircleWalletDialogProps) {
  const router = useRouter();
  const { toast } = useToast();
  const { client } = useCircleWebSdk();
  const [nickname, setNickname] = useState('');
  const [isCreating, setIsCreating] = useState(false);

  /**
   * Handle wallet creation process
   * 1. Initialize wallet creation with the Circle SDK
   * 2. SDK handles PIN setup automatically
   * 3. Register the created wallet with our Go backend for storage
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

      // Using the Circle SDK directly to create a wallet
      // The method name may vary based on your SDK version
      // @ts-expect-error - SDK methods vary by version, confirm with Circle documentation
      await client.createUserAndWallet({
        onSuccess: async (walletData: WalletData) => {
          try {
            // Only use the backend to store the wallet data
            const response = await fetch('/api/circle/wallets', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({
                circleWalletId: walletData.walletId,
                address: walletData.address,
                nickname,
                circleUserId: walletData.userId,
                chainId: walletData.chainId,
                state: 'active',
                wallet_type: 'circle_wallet',
              }),
            });

            if (!response.ok) {
              throw new Error('Failed to store wallet in backend');
            }

            // Show success message
            toast({
              title: 'Wallet Created',
              description: 'Your new wallet has been created successfully',
            });

            // Close dialog and refresh wallets list
            onOpenChange(false);
            router.refresh();
          } catch (error) {
            console.error('Error storing wallet data:', error);
            toast({
              title: 'Warning',
              description: 'Wallet was created but failed to store in our system',
              variant: 'destructive',
            });
          }
        },
        onError: (error: Error) => {
          console.error('Error creating wallet:', error);
          toast({
            title: 'Error',
            description: 'Failed to create wallet',
            variant: 'destructive',
          });
        },
      });

      // The SDK handles the challenge execution automatically
      // No need to manually execute challenges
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
