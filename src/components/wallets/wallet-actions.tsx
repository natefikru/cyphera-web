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
import { Plus, CircleSlash, CircleIcon, WalletIcon } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import { useCircleSDK } from '@/hooks/use-circle-sdk';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';

/**
 * WalletActions component
 *
 * Provides a dropdown menu for wallet management actions including:
 * - Connecting an existing wallet
 * - Creating a Circle wallet
 * - Testing the Circle SDK
 */
export function WalletActions() {
  const [isOpen, setIsOpen] = useState(false);
  const [isTestingDialogOpen, setIsTestingDialogOpen] = useState(false);
  const [isTesting, setIsTesting] = useState(false);

  const { toast } = useToast();
  const circleSDK = useCircleSDK();

  // Test the Circle SDK initialization status
  async function testCircleSDK() {
    setIsTesting(true);
    try {
      const status = `SDK initialized: ${circleSDK.isInitialized}`;
      setIsTestingDialogOpen(true);
      toast({
        title: 'Circle SDK Status',
        description: status,
      });
      return status;
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : 'Unknown error occurred';
      toast({
        title: 'Circle SDK Error',
        description: errorMsg,
        variant: 'destructive',
      });
      return `Error: ${errorMsg}`;
    } finally {
      setIsTesting(false);
    }
  }

  // For simplicity and to avoid linter errors, we'll use direct navigation instead
  const navigateToAddWallet = () => {
    window.location.href = '/wallets?action=add';
  };

  const navigateToCreateCircleWallet = () => {
    window.location.href = '/wallets?action=create-circle';
  };

  return (
    <div className="flex items-center space-x-2">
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
              navigateToAddWallet();
              setIsOpen(false);
            }}
            className="flex items-center cursor-pointer"
          >
            <WalletIcon className="mr-2 h-4 w-4" />
            Connect Existing Wallet
          </DropdownMenuItem>
          <DropdownMenuItem
            onClick={() => {
              navigateToCreateCircleWallet();
              setIsOpen(false);
            }}
            className="flex items-center cursor-pointer"
          >
            <CircleIcon className="mr-2 h-4 w-4" />
            Create Circle Wallet
          </DropdownMenuItem>
          <DropdownMenuItem
            onClick={async () => {
              await testCircleSDK();
              setIsOpen(false);
            }}
            disabled={isTesting}
            className="flex items-center cursor-pointer"
          >
            <CircleSlash className="mr-2 h-4 w-4" />
            Test Circle SDK
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Test Result Dialog */}
      <Dialog open={isTestingDialogOpen} onOpenChange={setIsTestingDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Circle SDK Status</DialogTitle>
            <DialogDescription>
              Circle SDK initialization state:{' '}
              {circleSDK.isInitialized ? 'Initialized' : 'Not Initialized'}
            </DialogDescription>
          </DialogHeader>
        </DialogContent>
      </Dialog>
    </div>
  );
}
