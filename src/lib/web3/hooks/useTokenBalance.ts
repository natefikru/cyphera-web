import { useState, useEffect } from 'react';
import { Address, formatUnits } from 'viem';
import { useReadContract, useAccount } from 'wagmi';
import { useToast } from '@/components/ui/use-toast';

// The specific token contract address we want to check
const TOKEN_CONTRACT_ADDRESS = '0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238';

// ERC20 token ABI for balance checking
const TOKEN_ABI = [
  {
    constant: true,
    inputs: [{ name: 'owner', type: 'address' }],
    name: 'balanceOf',
    outputs: [{ name: '', type: 'uint256' }],
    type: 'function',
  },
  {
    constant: true,
    inputs: [],
    name: 'decimals',
    outputs: [{ name: '', type: 'uint8' }],
    type: 'function',
  },
  {
    constant: true,
    inputs: [],
    name: 'symbol',
    outputs: [{ name: '', type: 'string' }],
    type: 'function',
  },
  {
    constant: true,
    inputs: [],
    name: 'name',
    outputs: [{ name: '', type: 'string' }],
    type: 'function',
  },
] as const;

interface UseTokenBalanceReturn {
  balance: bigint | undefined;
  formattedBalance: string;
  tokenSymbol: string | undefined;
  tokenName: string | undefined;
  isLoading: boolean;
  refetch: () => void;
}

/**
 * Hook to get the balance of a specific token for a given address
 * @param address The address to check the balance for
 * @returns The token balance information
 */
export function useTokenBalance(address?: Address): UseTokenBalanceReturn {
  const { isConnected } = useAccount();
  const [tokenSymbol, setTokenSymbol] = useState<string | undefined>(undefined);
  const [tokenName, setTokenName] = useState<string | undefined>(undefined);
  const [decimals, setDecimals] = useState<number>(18); // Default to 18 decimals

  // Read token balance
  const { data: balanceData, isLoading: isLoadingBalance, refetch: refetchBalance } = useReadContract({
    address: TOKEN_CONTRACT_ADDRESS as Address,
    abi: TOKEN_ABI,
    functionName: 'balanceOf',
    args: address ? [address] : undefined,
    query: {
      enabled: !!address && isConnected,
      refetchInterval: 30000, // Refetch every 30 seconds
    },
  });

  // Read token decimals
  const { data: decimalsData, isLoading: isLoadingDecimals } = useReadContract({
    address: TOKEN_CONTRACT_ADDRESS as Address,
    abi: TOKEN_ABI,
    functionName: 'decimals',
    query: {
      enabled: isConnected,
    },
  });

  // Read token symbol
  const { data: symbolData, isLoading: isLoadingSymbol } = useReadContract({
    address: TOKEN_CONTRACT_ADDRESS as Address,
    abi: TOKEN_ABI,
    functionName: 'symbol',
    query: {
      enabled: isConnected,
    },
  });

  // Read token name
  const { data: nameData, isLoading: isLoadingName } = useReadContract({
    address: TOKEN_CONTRACT_ADDRESS as Address,
    abi: TOKEN_ABI,
    functionName: 'name',
    query: {
      enabled: isConnected,
    },
  });

  // Update token metadata when data is loaded
  useEffect(() => {
    if (decimalsData !== undefined) {
      setDecimals(Number(decimalsData));
    }
    if (symbolData !== undefined) {
      setTokenSymbol(symbolData as string);
    }
    if (nameData !== undefined) {
      setTokenName(nameData as string);
    }
  }, [decimalsData, symbolData, nameData]);

  // Ensure balance is properly typed as bigint
  const balance = balanceData as bigint | undefined;

  // Format balance with the correct number of decimals
  const formattedBalance = balance 
    ? formatUnits(balance, decimals)
    : '0.00';

  const isLoading = isLoadingBalance || isLoadingDecimals || isLoadingSymbol || isLoadingName;

  return {
    balance,
    formattedBalance,
    tokenSymbol,
    tokenName,
    isLoading,
    refetch: refetchBalance,
  };
} 