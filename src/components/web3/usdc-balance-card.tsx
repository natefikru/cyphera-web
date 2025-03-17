'use client';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useSmartAccount } from '@/lib/web3/hooks/useSmartAccount';
import { useUSDCBalance } from '@/lib/web3/hooks/useUSDCBalance';
import { Loader2, RefreshCw } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

export function USDCBalanceCard() {
  const { smartAccountAddress, isCreatingSmartAccount } = useSmartAccount();
  const {
    formattedBalance,
    isLoading,
    isRequestingFaucet,
    requestFaucet,
    refetch,
    canRequestFaucet,
    lastFaucetRequest,
    timeUntilNextRequest,
  } = useUSDCBalance(smartAccountAddress || undefined);

  // Format time until next request
  const formatTimeRemaining = () => {
    if (!timeUntilNextRequest) return null;
    
    const minutes = Math.floor(timeUntilNextRequest / (60 * 1000));
    const seconds = Math.floor((timeUntilNextRequest % (60 * 1000)) / 1000);
    
    return `${minutes}m ${seconds}s`;
  };

  const handleRequestFaucet = async () => {
    if (!smartAccountAddress) return;
    await requestFaucet(smartAccountAddress);
  };

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg">USDC Balance</CardTitle>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => refetch()}
            disabled={isLoading}
            title="Refresh balance"
          >
            <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
            <span className="sr-only">Refresh balance</span>
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {isCreatingSmartAccount ? (
            <div className="flex items-center justify-center py-4">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
              <span className="ml-2 text-muted-foreground">Creating MetaMask smart account...</span>
            </div>
          ) : !smartAccountAddress ? (
            <div className="text-center py-4 text-muted-foreground">
              Connect your wallet to view your USDC balance
            </div>
          ) : (
            <>
              <div className="flex flex-col space-y-1">
                <div className="text-2xl font-bold">{formattedBalance} USDC</div>
                <div className="text-xs text-muted-foreground truncate">
                  MetaMask Smart Account: {smartAccountAddress}
                </div>
              </div>
              
              <Button
                className="w-full"
                onClick={handleRequestFaucet}
                disabled={
                  isRequestingFaucet || 
                  !canRequestFaucet || 
                  !smartAccountAddress
                }
              >
                {isRequestingFaucet ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Requesting USDC...
                  </>
                ) : !canRequestFaucet ? (
                  `Request again in ${formatTimeRemaining()}`
                ) : (
                  'Request USDC from Faucet'
                )}
              </Button>
              
              {lastFaucetRequest && (
                <div className="text-xs text-muted-foreground text-center">
                  Last request: {formatDistanceToNow(lastFaucetRequest, { addSuffix: true })}
                </div>
              )}
            </>
          )}
        </div>
      </CardContent>
    </Card>
  );
} 