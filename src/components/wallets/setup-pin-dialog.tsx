'use client';

import { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Loader2 } from 'lucide-react';
import { useCircleSDK } from '@/hooks/use-circle-sdk';
import { useToast } from '@/components/ui/use-toast';
import { v4 as uuidv4 } from 'uuid';
import { CircleAPI } from '@/services/cyphera-api/circle';

interface SetupPinDialogProps {
  /**
   * Whether the dialog is open
   */
  open: boolean;

  /**
   * Callback when the open state changes
   */
  onOpenChange: (open: boolean) => void;

  /**
   * Callback when PIN setup is complete
   */
  onComplete?: () => void;

  /**
   * Optional challenge ID to use (if already created)
   */
  challengeId?: string;
}

export function SetupPinDialog({
  open,
  onOpenChange,
  onComplete,
  challengeId: initialChallengeId,
}: SetupPinDialogProps) {
  const { client } = useCircleSDK();
  const { toast } = useToast();
  const [isProcessing, setIsProcessing] = useState(false);
  const [challengeId, setChallengeId] = useState<string | undefined>(initialChallengeId);

  // When the dialog opens, create a challenge if none exists
  const handleOpenChange = async (newOpen: boolean) => {
    if (newOpen && !challengeId && client) {
      await createPinChallenge();
    }

    if (!newOpen) {
      // Reset state when dialog closes without completing
      setChallengeId(undefined);
    }

    onOpenChange(newOpen);
  };

  // Create a PIN challenge
  const createPinChallenge = async () => {
    if (!client) {
      toast({
        title: 'SDK Not Ready',
        description: 'Circle SDK is not initialized',
        variant: 'destructive',
      });
      return;
    }

    try {
      setIsProcessing(true);
      const circleApi = new CircleAPI();

      // Create a unique idempotency key
      const idempotencyKey = uuidv4();

      // Create a PIN challenge - note the API expects idempotency_key in body
      const challengeResponse = await circleApi.createPinChallenge(idempotencyKey);

      if (challengeResponse && challengeResponse.data && challengeResponse.data.challenge) {
        // Extract challenge ID from the response
        const newChallengeId = challengeResponse.data.challenge.id;
        setChallengeId(newChallengeId);

        // Execute the challenge immediately
        await executeChallenge(newChallengeId);
      } else {
        throw new Error('Failed to create PIN challenge');
      }
    } catch (error) {
      console.error('Error creating PIN challenge:', error);
      toast({
        title: 'PIN Setup Failed',
        description: 'There was an error initiating PIN setup',
        variant: 'destructive',
      });
      // Close the dialog on error
      onOpenChange(false);
    } finally {
      setIsProcessing(false);
    }
  };

  // Execute a challenge using the Circle SDK
  const executeChallenge = async (challengeId: string) => {
    if (!client) {
      toast({
        title: 'SDK Not Ready',
        description: 'Circle SDK is not initialized',
        variant: 'destructive',
      });
      return;
    }

    try {
      setIsProcessing(true);

      // Execute the challenge - this will show the Circle UI for PIN setup
      await new Promise<void>((resolve, reject) => {
        client.execute(challengeId, (error) => {
          if (error) {
            console.error('PIN setup failed:', error);
            reject(error);
          } else {
            // Challenge completed successfully
            resolve();
          }
        });
      });

      // PIN setup was successful
      toast({
        title: 'PIN Setup Complete',
        description: 'You&apos;ll now be able to create Circle wallets',
      });

      // Call the complete callback
      onComplete?.();

      // Close the dialog
      onOpenChange(false);
    } catch (error) {
      console.error('Error executing challenge:', error);
      toast({
        title: 'PIN Setup Failed',
        description: 'There was an error during PIN setup',
        variant: 'destructive',
      });
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Set Up Circle Wallet PIN</DialogTitle>
          <DialogDescription>
            You need to set up a secure PIN to protect your Circle wallet and transactions.
          </DialogDescription>
        </DialogHeader>

        <div className="py-4">
          <p className="text-sm text-muted-foreground mb-4">Your PIN should be:</p>
          <ul className="list-disc pl-5 text-sm space-y-1 text-muted-foreground">
            <li>At least 6 digits long</li>
            <li>Not easily guessable (avoid sequential numbers or repeating digits)</li>
            <li>Kept private and not shared with others</li>
          </ul>
        </div>

        <DialogFooter>
          <Button
            onClick={() => challengeId && executeChallenge(challengeId)}
            disabled={isProcessing || !challengeId}
          >
            {isProcessing ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Processing...
              </>
            ) : (
              'Continue'
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
