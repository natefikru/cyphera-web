'use client';

import { useState, useRef, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { useAccount } from 'wagmi';
import { Loader2 } from 'lucide-react';
import { createAndSignDelegation, formatDelegation } from '@/lib/web3/delegation/delegation-service';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { useToast } from '@/components/ui/use-toast';
import { useSmartAccount } from '@/lib/web3/hooks/useSmartAccount';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';

// Client-only icon component to prevent hydration mismatches
function ClientOnlyIcon({ icon: Icon, ...props }: { icon: any, [key: string]: any }) {
  const [isMounted, setIsMounted] = useState(false);
  
  useEffect(() => {
    setIsMounted(true);
  }, []);
  
  if (!isMounted) {
    return <span className={props.className || ""} />;
  }
  
  return <Icon {...props} />;
}

interface DelegationButtonProps {
  productId: string;
  disabled?: boolean;
}

// This is a mock function to get the merchant address from a product ID
// In a real application, this would fetch the data from an API or database
async function getMerchantAddressFromProductId(productId: string): Promise<`0x${string}`> {
  // Mock implementation - replace with actual implementation
  console.log(`Getting merchant address for product ID: ${productId}`);
  // Return a mock address for now
  return '0x1234567890123456789012345678901234567890' as `0x${string}`;
}

export function DelegationButton({ productId, disabled }: DelegationButtonProps) {
  const { address, isConnected } = useAccount();
  const { smartAccount, smartAccountAddress, isWalletCompatible, isMetaMask } = useSmartAccount();
  const [isCreatingDelegation, setIsCreatingDelegation] = useState(false);
  const [signedDelegation, setSignedDelegation] = useState<string | null>(null);
  const [showDelegationDialog, setShowDelegationDialog] = useState(false);
  const [signingStage, setSigningStage] = useState<'idle' | 'creating' | 'signing' | 'complete'>('idle');
  const { toast } = useToast();
  const pendingRequestRef = useRef(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  async function handleCreateDelegation() {
    if (pendingRequestRef.current) {
      toast({
        title: 'Request Already Pending',
        description: 'A MetaMask request is already pending. Please check your MetaMask extension.',
        variant: 'destructive',
      });
      return;
    }

    if (!isConnected || !address) {
      toast({
        title: 'Wallet Not Connected',
        description: 'Please connect your wallet first.',
        variant: 'destructive',
      });
      return;
    }

    if (!isMetaMask) {
      toast({
        title: 'MetaMask Required',
        description: 'Please connect with MetaMask to use delegation features.',
        variant: 'destructive',
      });
      return;
    }

    if (!isWalletCompatible) {
      toast({
        title: 'Wallet Not Compatible',
        description: 'Your wallet does not support message signing. This may happen with hardware wallets or certain wallet types.',
        variant: 'destructive',
      });
      return;
    }

    if (!smartAccountAddress && isWalletCompatible) {
      toast({
        title: 'Smart Account Not Ready',
        description: 'Please wait for your MetaMask smart account to be created.',
        variant: 'destructive',
      });
      return;
    }

    let error: Error | null = null;
    
    try {
      pendingRequestRef.current = true;
      setIsCreatingDelegation(true);
      setSigningStage('creating');
      
      // Get the merchant address from the product ID
      const targetAddress = await getMerchantAddressFromProductId(productId);
      
      // Create the delegation with the correct parameters
      const delegation = await createAndSignDelegation(
        { address },
        targetAddress,
        smartAccount
      );
      
      if (!delegation) {
        throw new Error('Failed to create delegation');
      }
      
      // Format the delegation for display
      const formattedDelegation = formatDelegation(delegation);
      setSignedDelegation(formattedDelegation);
      
      // Show the delegation dialog
      setShowDelegationDialog(true);
      setSigningStage('complete');
      
      toast({
        title: 'Delegation Created',
        description: 'Your delegation has been created successfully.',
      });
    } catch (err) {
      console.error('Error creating delegation:', err);
      error = err instanceof Error ? err : new Error('Failed to create delegation');
      
      // Check if the error is related to user rejection or pending request
      const errorMessage = error.message.toLowerCase();
      const isUserRejection = errorMessage.includes('reject') || 
                             errorMessage.includes('denied') ||
                             errorMessage.includes('cancelled');
      const isPendingRequest = errorMessage.includes('already pending');
      
      if (isPendingRequest) {
        toast({
          title: 'Request Already Pending',
          description: 'A MetaMask request is already pending. Please check your MetaMask extension and respond to the existing request.',
          variant: 'destructive',
        });
      } else {
        toast({
          title: isUserRejection ? 'Request Rejected' : 'Delegation Failed',
          description: isUserRejection 
            ? 'You rejected the signature request. Please approve the request to create a delegation.' 
            : error.message,
          variant: 'destructive',
        });
      }
    } finally {
      setIsCreatingDelegation(false);
      // Only reset pending request if it's not a "request already pending" error
      if (!error || !error.message.toLowerCase().includes('already pending')) {
        pendingRequestRef.current = false;
      }
    }
  }

  return (
    <>
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <div>
              <Button
                onClick={handleCreateDelegation}
                disabled={disabled || isCreatingDelegation || (!smartAccountAddress && isWalletCompatible) || !isConnected || !isWalletCompatible || !isMetaMask || pendingRequestRef.current}
                variant="secondary"
                suppressHydrationWarning
              >
                {isCreatingDelegation ? (
                  <>
                    {mounted && <ClientOnlyIcon icon={Loader2} className="mr-2 h-4 w-4 animate-spin" />}
                    <span suppressHydrationWarning>
                      {signingStage === 'creating'
                        ? 'Creating Delegation...'
                        : signingStage === 'signing'
                        ? 'Waiting for MetaMask...'
                        : 'Processing...'}
                    </span>
                  </>
                ) : (
                  <span suppressHydrationWarning>
                    {!isConnected
                      ? 'Connect Wallet to Delegate'
                      : !isMetaMask
                      ? 'MetaMask Required'
                      : !isWalletCompatible
                      ? 'Wallet Not Compatible'
                      : !smartAccountAddress
                      ? 'Delegate Payment'
                      : 'Delegate Payment'}
                  </span>
                )}
              </Button>
            </div>
          </TooltipTrigger>
          <TooltipContent>
            <p>
              {!isConnected
                ? 'Connect your wallet to delegate payment'
                : !isMetaMask
                ? 'MetaMask is required for delegation'
                : !isWalletCompatible
                ? 'Your wallet does not support message signing'
                : !smartAccountAddress
                ? 'Create a smart account first'
                : isCreatingDelegation
                ? 'Creating delegation...'
                : 'Delegate payment to someone else'}
            </p>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>

      {signedDelegation && (
        <Dialog open={showDelegationDialog} onOpenChange={setShowDelegationDialog}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Delegation Created</DialogTitle>
              <DialogDescription>
                Share this delegation link with someone else to let them pay for this product.
              </DialogDescription>
            </DialogHeader>
            <div className="flex flex-col space-y-4">
              <div className="bg-muted p-4 rounded-md overflow-auto">
                <pre className="text-xs whitespace-pre-wrap break-all">{signedDelegation}</pre>
              </div>
              <Button
                onClick={() => {
                  navigator.clipboard.writeText(signedDelegation);
                  toast({
                    title: 'Copied',
                    description: 'Delegation copied to clipboard',
                  });
                }}
              >
                Copy Delegation
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </>
  );
} 