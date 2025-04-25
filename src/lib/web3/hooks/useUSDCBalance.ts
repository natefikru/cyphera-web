'use client';

import { useState, useEffect } from 'react';
import { Address, formatUnits } from 'viem';
import { useReadContract, useAccount } from 'wagmi';
import { useToast } from '@/components/ui/use-toast';

// Rate limiting: one request per hour
const FAUCET_RATE_LIMIT_MS = 60 * 60 * 1000; // 1 hour

interface UseUSDCBalanceReturn {
  balance: bigint | undefined;
  formattedBalance: string;
  isLoading: boolean;
  isRequestingFaucet: boolean;
  requestFaucet: (address: Address) => Promise<void>;
  refetch: () => void;
  lastFaucetRequest: Date | null;
  canRequestFaucet: boolean;
  timeUntilNextRequest: number | null;
  error: Error | null;
}

// USDC contract ABI for balance checking
const USDC_ABI = [
  {
    constant: true,
    inputs: [{ name: 'owner', type: 'address' }],
    name: 'balanceOf',
    outputs: [{ name: '', type: 'uint256' }],
    type: 'function',
  },
] as const;

export function useUSDCBalance(address?: Address): UseUSDCBalanceReturn {
  const { toast } = useToast();
  const { isConnected } = useAccount();
  const [isRequestingFaucet, setIsRequestingFaucet] = useState(false);
  const [lastFaucetRequest, setLastFaucetRequest] = useState<Date | null>(() => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('lastFaucetRequest');
      return stored ? new Date(stored) : null;
    }
    return null;
  });
  const [timeUntilNextRequest, setTimeUntilNextRequest] = useState<number | null>(null);
  const [error, setError] = useState<Error | null>(null);

  // Get USDC contract address from environment config
  const usdcContractAddress = process.env.NEXT_PUBLIC_USDC_CONTRACT_ADDRESS as Address;

  // Read USDC balance
  const {
    data: balanceData,
    isLoading,
    refetch,
    error: readError,
  } = useReadContract({
    address: usdcContractAddress,
    abi: USDC_ABI,
    functionName: 'balanceOf',
    args: address ? [address] : undefined,
    query: {
      enabled: !!address && isConnected && !!usdcContractAddress,
      refetchInterval: 30000, // Refetch every 30 seconds
    },
  });

  useEffect(() => {
    if (readError) {
      setError(readError);
    }
  }, [readError]);

  // Ensure balance is properly typed as bigint
  const balance = balanceData as bigint | undefined;

  // Format balance with 6 decimals (USDC has 6 decimals)
  const formattedBalance = balance ? formatUnits(balance, 6) : '0.00';

  // Check if user can request from faucet
  const canRequestFaucet =
    !lastFaucetRequest || Date.now() - lastFaucetRequest.getTime() >= FAUCET_RATE_LIMIT_MS;

  // Update countdown timer
  useEffect(() => {
    if (!lastFaucetRequest || canRequestFaucet) {
      setTimeUntilNextRequest(null);
      return;
    }

    const interval = setInterval(() => {
      const timeLeft = FAUCET_RATE_LIMIT_MS - (Date.now() - lastFaucetRequest.getTime());
      setTimeUntilNextRequest(timeLeft > 0 ? timeLeft : null);

      if (timeLeft <= 0) {
        clearInterval(interval);
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [lastFaucetRequest, canRequestFaucet]);

  // Request USDC from faucet
  const requestFaucet = async (address: Address) => {
    if (!address) {
      toast({
        title: 'Error',
        description: 'No address provided',
        variant: 'destructive',
      });
      return;
    }

    if (!canRequestFaucet) {
      const timeLeft = lastFaucetRequest
        ? Math.ceil(
            (FAUCET_RATE_LIMIT_MS - (Date.now() - lastFaucetRequest.getTime())) / (60 * 1000)
          )
        : 0;

      toast({
        title: 'Rate Limited',
        description: `You can request USDC again in ${timeLeft} minutes`,
        variant: 'destructive',
      });
      return;
    }

    try {
      setIsRequestingFaucet(true);

      // Call our API endpoint which will then call Circle's faucet API
      const response = await fetch('/api/faucet', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          address,
          blockchain: 'ETH-SEPOLIA',
          usdc: true,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to request USDC from faucet');
      }

      // Update last request time
      const now = new Date();
      setLastFaucetRequest(now);
      localStorage.setItem('lastFaucetRequest', now.toISOString());

      toast({
        title: 'Success',
        description:
          'USDC tokens requested successfully. They should arrive in your wallet shortly.',
      });

      // Refetch balance after a short delay to allow the transaction to be processed
      setTimeout(() => {
        refetch();
      }, 5000);
    } catch (error) {
      toast({
        title: 'Error',
        description: error instanceof Error ? error.message : 'Failed to request USDC from faucet',
        variant: 'destructive',
      });
    } finally {
      setIsRequestingFaucet(false);
    }
  };

  return {
    balance,
    formattedBalance,
    isLoading,
    isRequestingFaucet,
    requestFaucet,
    refetch,
    lastFaucetRequest,
    canRequestFaucet,
    timeUntilNextRequest,
    error,
  };
}
