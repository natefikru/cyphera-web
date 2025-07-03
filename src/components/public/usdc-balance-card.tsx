'use client';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Loader2, RefreshCw } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { useWeb3Auth, useWeb3AuthUser } from '@web3auth/modal/react';
import { useState, useEffect } from 'react';
import { type Address } from 'viem';
import { PublicProductTokenResponse } from '@/types/product';
import { useToast } from '@/components/ui/use-toast';

// Hook for Web3Auth wallet and USDC balance - following existing patterns
function useWeb3AuthUSDCBalance(productNetwork?: PublicProductTokenResponse) {
  const [walletAddress, setWalletAddress] = useState<Address | null>(null);
  const [isLoadingWallet, setIsLoadingWallet] = useState(false);
  const [formattedBalance, setFormattedBalance] = useState('0.00');
  const [isLoading, setIsLoading] = useState(false);
  const [isRequestingFaucet, setIsRequestingFaucet] = useState(false);
  const [lastFaucetRequest, setLastFaucetRequest] = useState<Date | null>(() => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('lastFaucetRequest');
      return stored ? new Date(stored) : null;
    }
    return null;
  });
  
  const { web3Auth, isConnected } = useWeb3Auth();
  const { userInfo } = useWeb3AuthUser();
  const { toast } = useToast();

  // Rate limiting: 5 minutes between requests (for testing)
  const FAUCET_RATE_LIMIT_MS = 5 * 60 * 1000;
  const canRequestFaucet = !lastFaucetRequest || Date.now() - lastFaucetRequest.getTime() >= FAUCET_RATE_LIMIT_MS;
  const timeUntilNextRequest = lastFaucetRequest ? Math.max(0, FAUCET_RATE_LIMIT_MS - (Date.now() - lastFaucetRequest.getTime())) : null;

  // USDC contract addresses for different networks
  const getUsdcContractAddress = (networkName: string): Address | null => {
    const usdcAddresses: Record<string, Address> = {
      'Ethereum Sepolia': '0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238', // Official Circle USDC on Sepolia
      'Polygon Amoy': '0x41E94Eb019C0762f9Bfcf9Fb1E58725BfB0e7582',
      'Avalanche Fuji': '0x5425890298aed601595a70AB815c96711a31Bc65',
      'Arbitrum Sepolia': '0x75faf114eafb1BDbe2F0316DF893fd58CE46AA4d',
      'Base Sepolia': '0x036CbD53842c5426634e7929541eC2318f3dCF7e',
    };
    return usdcAddresses[networkName] || null;
  };

  // Get wallet address effect
  useEffect(() => {
    async function getWalletAddress() {
      if (!isConnected || !web3Auth?.provider || !userInfo) {
        setWalletAddress(null);
        return;
      }

      try {
        setIsLoadingWallet(true);
        const accounts = await web3Auth.provider.request({
          method: "eth_accounts",
        }) as string[];
        
        if (accounts && Array.isArray(accounts) && accounts.length > 0) {
          setWalletAddress(accounts[0] as Address);
        }
      } catch (error) {
        console.error('❌ Failed to get Web3Auth wallet address:', error);
        setWalletAddress(null);
      } finally {
        setIsLoadingWallet(false);
      }
    }

    getWalletAddress();
  }, [isConnected, web3Auth?.provider, userInfo]);

  // Fetch USDC balance function
  const refetch = async () => {
    if (!walletAddress || !productNetwork || !web3Auth?.provider) {
      console.log('❌ Missing requirements for balance fetch:', {
        walletAddress: !!walletAddress,
        productNetwork: !!productNetwork,
        provider: !!web3Auth?.provider
      });
      return;
    }

    const usdcAddress = getUsdcContractAddress(productNetwork.network_name);
    if (!usdcAddress) {
      console.log('❌ USDC contract address not found for network:', productNetwork.network_name);
      return;
    }

    try {
      setIsLoading(true);
      
      // First, check what network we're currently connected to
      const currentChainId = await web3Auth.provider.request({
        method: 'eth_chainId',
      }) as string;
      
      console.log('🔍 Current network details:', {
        productNetworkName: productNetwork.network_name,
        productChainId: productNetwork.network_chain_id,
        currentChainId: currentChainId,
        currentChainIdDecimal: parseInt(currentChainId, 16),
        usdcContractAddress: usdcAddress,
        walletAddress: walletAddress
      });

      // Get the expected chain ID for this network
      const expectedChainId = productNetwork.network_chain_id;
      const currentChainIdDecimal = parseInt(currentChainId, 16);
      
      // Switch network if needed
      if (expectedChainId && currentChainIdDecimal !== Number(expectedChainId)) {
        console.log(`🔄 Switching from chain ${currentChainIdDecimal} to ${expectedChainId}`);
        
        try {
          await web3Auth.provider.request({
            method: 'wallet_switchEthereumChain',
            params: [{ chainId: `0x${Number(expectedChainId).toString(16)}` }],
          });
          console.log('✅ Network switched successfully');
        } catch (switchError) {
          console.error('❌ Failed to switch network:', switchError);
          // Continue with current network for now
        }
      }
      
      // Create contract call data for balanceOf function
      const data = `0x70a08231000000000000000000000000${walletAddress.slice(2)}`;
      
      console.log('📞 Making balance call:', {
        to: usdcAddress,
        data: data,
        network: productNetwork.network_name
      });
      
      const result = await web3Auth.provider.request({
        method: 'eth_call',
        params: [
          {
            to: usdcAddress,
            data: data,
          },
          'latest'
        ],
      }) as string;

      console.log('📞 Raw balance result:', result);

      // Convert hex result to decimal and format (USDC has 6 decimals)
      const hexResult = result === '0x' || !result ? '0x0' : result;
      
      try {
        const balanceWei = BigInt(hexResult);
        const balanceFormatted = (Number(balanceWei) / 1000000).toFixed(2);
        setFormattedBalance(balanceFormatted);
        console.log('✅ USDC balance fetched successfully:', balanceFormatted, 'USDC', 'on', productNetwork.network_name);
      } catch (conversionError) {
        console.error('❌ Failed to convert balance result:', hexResult, conversionError);
        setFormattedBalance('0.00');
      }
      
    } catch (error) {
      console.error('❌ Failed to fetch USDC balance:', error);
      setFormattedBalance('0.00');
    } finally {
      setIsLoading(false);
    }
  };

  // Fetch balance when wallet address or network changes
  useEffect(() => {
    if (walletAddress && productNetwork) {
      refetch();
    }
  }, [walletAddress, productNetwork?.network_name]);

  // Request faucet function (following your pattern)
  const requestFaucet = async (address: Address) => {
    if (!productNetwork) {
      toast({
        title: 'Error',
        description: 'Network information not available',
        variant: 'destructive',
      });
      return;
    }

    // Map network name to Circle blockchain identifier
    const getBlockchainIdentifier = (networkName: string) => {
      const networkMap: Record<string, string> = {
        'Polygon Amoy': 'MATIC-AMOY',
        'Ethereum Sepolia': 'ETH-SEPOLIA',
        'Avalanche Fuji': 'AVAX-FUJI',
        'Arbitrum Sepolia': 'ARB-SEPOLIA', 
        'Base Sepolia': 'BASE-SEPOLIA',
        'Unichain Sepolia': 'UNI-SEPOLIA',
        'Optimism Sepolia': 'OP-SEPOLIA',
      };
      return networkMap[networkName] || null;
    };

    const blockchainIdentifier = getBlockchainIdentifier(productNetwork.network_name);
    if (!blockchainIdentifier) {
      toast({
        title: 'Error', 
        description: `Faucet not available for ${productNetwork.network_name}`,
        variant: 'destructive',
      });
      return;
    }

    if (!canRequestFaucet) {
      const timeLeft = lastFaucetRequest
        ? Math.ceil((FAUCET_RATE_LIMIT_MS - (Date.now() - lastFaucetRequest.getTime())) / (60 * 1000))
        : 0;
      toast({
        title: 'Rate Limited',
        description: `You can request USDC again in ${timeLeft} minute${timeLeft !== 1 ? 's' : ''}`,
        variant: 'destructive',
      });
      return;
    }

    setIsRequestingFaucet(true);
    
    try {
      const response = await fetch('/api/faucet', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          address,
          blockchain: blockchainIdentifier,
          usdc: true,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || 'Failed to request USDC from faucet');
      }

      const now = new Date();
      setLastFaucetRequest(now);
      localStorage.setItem('lastFaucetRequest', now.toISOString());

      toast({
        title: 'Success',
        description: 'USDC tokens requested successfully. They should arrive shortly.',
      });

      // Refresh balance after 5 seconds
      setTimeout(() => {
        refetch();
      }, 5000);
    } catch (error) {
      toast({
        title: 'Error',
        description: error instanceof Error ? error.message : 'Failed to request faucet',
        variant: 'destructive',
      });
    } finally {
      setIsRequestingFaucet(false);
    }
  };

  return {
    walletAddress,
    isLoadingWallet,
    isConnected: isConnected && !!userInfo,
    formattedBalance,
    isLoading,
    isRequestingFaucet,
    requestFaucet,
    refetch,
    canRequestFaucet,
    lastFaucetRequest,
    timeUntilNextRequest,
  };
}

interface USDCBalanceCardProps {
  productNetwork?: PublicProductTokenResponse;
}

export function USDCBalanceCard({ productNetwork }: USDCBalanceCardProps) {
  const {
    walletAddress,
    isLoadingWallet,
    isConnected,
    formattedBalance,
    isLoading,
    isRequestingFaucet,
    requestFaucet,
    refetch,
    canRequestFaucet,
    lastFaucetRequest,
    timeUntilNextRequest,
  } = useWeb3AuthUSDCBalance(productNetwork);
  // Format time until next request (5 minute cooldown)
  const formatTimeRemaining = () => {
    if (!timeUntilNextRequest) return null;

    const minutes = Math.floor(timeUntilNextRequest / (60 * 1000));
    const seconds = Math.floor((timeUntilNextRequest % (60 * 1000)) / 1000);

    return `${minutes}m ${seconds}s`;
  };

  const handleRequestFaucet = async () => {
    if (!walletAddress) return;
    await requestFaucet(walletAddress);
  };

  // Hide component when not connected (following your requirement)
  if (!isConnected) {
    return null;
  }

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
          {isLoadingWallet ? (
            <div className="flex items-center justify-center py-4">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
              <span className="ml-2 text-muted-foreground">Loading Web3Auth wallet...</span>
            </div>
          ) : !walletAddress ? (
            <div className="text-center py-4 text-muted-foreground">
              Unable to get wallet address
            </div>
          ) : (
            <>
              <div className="flex flex-col space-y-1">
                <div className="text-2xl font-bold">{formattedBalance} USDC</div>
                {productNetwork && (
                  <div className="text-xs text-muted-foreground">
                    Network: {productNetwork.network_name}
                  </div>
                )}
              </div>

              {/* Only show faucet for USDC tokens */}
              {productNetwork?.token_symbol === 'USDC' && (
                <Button
                  className="w-full"
                  onClick={handleRequestFaucet}
                  disabled={isRequestingFaucet || !canRequestFaucet || !walletAddress}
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
              )}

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
