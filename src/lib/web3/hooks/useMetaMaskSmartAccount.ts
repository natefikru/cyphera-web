import { useState, useEffect } from 'react';
import { useAccount } from 'wagmi';
import { type Address } from 'viem';
import { useToast } from '@/components/ui/use-toast';
import { 
  toMetaMaskSmartAccount, 
  Implementation 
} from '@metamask-private/delegator-core-viem';
import { createPublicClient, http } from 'viem';
import { sepolia } from 'viem/chains';

interface UseMetaMaskSmartAccountReturn {
  smartAccountAddress: Address | null;
  isCreatingSmartAccount: boolean;
  error: Error | null;
  smartAccount: any | null;
}

// Create a public client for interacting with the blockchain
const publicClient = createPublicClient({
  chain: sepolia,
  transport: http(),
});

export function useMetaMaskSmartAccount(): UseMetaMaskSmartAccountReturn {
  const { address, isConnected } = useAccount();
  const [smartAccountAddress, setSmartAccountAddress] = useState<Address | null>(null);
  const [smartAccount, setSmartAccount] = useState<any | null>(null);
  const [isCreatingSmartAccount, setIsCreatingSmartAccount] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    async function createSmartAccount() {
      if (!isConnected || !address) return;
      
      try {
        setIsCreatingSmartAccount(true);
        setError(null);
        
        // Use the MetaMask delegation toolkit to create a smart account
        const account = { address } as const;
        
        // Create the smart account using the MetaMask delegation toolkit
        const newSmartAccount = await toMetaMaskSmartAccount({
          client: publicClient,
          implementation: Implementation.Hybrid,
          deployParams: [address, [], [], []],
          deploySalt: "" as `0x${string}`, // Static empty salt as specified
          signatory: { account },
        });
        
        // Set the smart account address and the smart account object
        setSmartAccountAddress(newSmartAccount.address);
        setSmartAccount(newSmartAccount);
        
        toast({
          title: 'Smart Account Created',
          description: 'Your MetaMask smart account has been created successfully.',
        });
        
      } catch (err) {
        console.error('Error creating MetaMask smart account:', err);
        setError(err instanceof Error ? err : new Error('Failed to create MetaMask smart account'));
        
        toast({
          title: 'Smart Account Creation Failed',
          description: err instanceof Error ? err.message : 'Failed to create MetaMask smart account',
          variant: 'destructive',
        });
      } finally {
        setIsCreatingSmartAccount(false);
      }
    }
    
    if (isConnected && address && !smartAccountAddress && !isCreatingSmartAccount) {
      createSmartAccount();
    }
    
    if (!isConnected) {
      setSmartAccountAddress(null);
      setSmartAccount(null);
    }
  }, [isConnected, address, smartAccountAddress, isCreatingSmartAccount, toast]);
  
  return {
    smartAccountAddress,
    isCreatingSmartAccount,
    error,
    smartAccount,
  };
} 