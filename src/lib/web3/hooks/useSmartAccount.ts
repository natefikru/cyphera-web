import { useState, useEffect } from 'react';
import { useAccount, useWalletClient, usePublicClient } from 'wagmi';
import { type Address, type PublicClient, type SignableMessage } from 'viem';
import { toMetaMaskSmartAccount, Implementation } from '@metamask/delegation-toolkit';
import { useToast } from '@/components/ui/use-toast';

// Types
interface SmartAccountState {
  address: Address | null;
  instance: any | null;
  isCreating: boolean;
  error: Error | null;
  isWalletCompatible: boolean;
  isMetaMask: boolean;
}

interface UseSmartAccountReturn {
  smartAccountAddress: Address | null;
  smartAccount: any | null;
  isCreatingSmartAccount: boolean;
  error: Error | null;
  isWalletCompatible: boolean;
  isMetaMask: boolean;
  createSmartAccount: () => Promise<void>;
  publicClient: PublicClient | undefined;
}

export function useSmartAccount(): UseSmartAccountReturn {
  const { address, isConnected } = useAccount();
  const { data: walletClient } = useWalletClient();
  const { toast } = useToast();

  // Get public client directly from Wagmi
  const publicClient = usePublicClient();

  const [state, setState] = useState<SmartAccountState>({
    address: null,
    instance: null,
    isCreating: false,
    error: null,
    isWalletCompatible: true,
    isMetaMask: false,
  });

  // Effect: Check wallet compatibility
  useEffect(() => {
    if (!isConnected || !walletClient) return;

    const checkWalletCompatibility = () => {
      const isMetaMask =
        typeof window !== 'undefined' &&
        typeof window.ethereum !== 'undefined' &&
        window.ethereum.isMetaMask;

      const hasSignMessage = typeof walletClient.signMessage === 'function';
      const hasSignTypedData = typeof walletClient.signTypedData === 'function';
      const isCompatible = hasSignMessage && hasSignTypedData && isMetaMask;

      setState((prev) => ({
        ...prev,
        isMetaMask,
        isWalletCompatible: isCompatible,
      }));

      if (!isMetaMask) {
        toast({
          title: 'MetaMask Required',
          description: 'Please connect with MetaMask to create a smart account.',
          variant: 'destructive',
        });
      } else if (!isCompatible) {
        toast({
          title: 'Wallet Not Compatible',
          description: 'Your wallet does not support required signing methods.',
          variant: 'destructive',
        });
      }
    };

    checkWalletCompatibility();
  }, [isConnected, walletClient, toast]);

  // Effect: Reset state on disconnect
  useEffect(() => {
    if (!isConnected) {
      setState({
        address: null,
        instance: null,
        isCreating: false,
        error: null,
        isWalletCompatible: true,
        isMetaMask: false,
      });
    }
  }, [isConnected]);

  // Effect: Automatically create smart account when wallet connects
  useEffect(() => {
    if (
      isConnected &&
      state.isWalletCompatible &&
      state.isMetaMask &&
      !state.instance &&
      !state.isCreating &&
      !state.error &&
      publicClient
    ) {
      createSmartAccount();
    }
  }, [
    isConnected,
    state.isWalletCompatible,
    state.isMetaMask,
    publicClient,
    state.instance,
    state.isCreating,
    state.error,
  ]);

  // Main function: Create smart account
  const createSmartAccount = async () => {
    if (
      !isConnected ||
      !address ||
      !state.isWalletCompatible ||
      !state.isMetaMask ||
      state.isCreating ||
      !walletClient ||
      !publicClient
    )
      return;

    try {
      setState((prev) => ({ ...prev, isCreating: true, error: null }));
      console.log('Creating smart account for EOA:', address, 'on chain:', publicClient.chain.id);

      const account = {
        address,
        signMessage: async (params: { message: SignableMessage }) => {
          return walletClient.signMessage(params);
        },
        signTypedData: async (params: any) => {
          return walletClient.signTypedData(params);
        },
      };

      const newSmartAccount = await toMetaMaskSmartAccount({
        client: publicClient,
        implementation: Implementation.Hybrid,
        deployParams: [address, [], [], []],
        deploySalt: '0x',
        signatory: { account },
      });

      console.log('Smart account created:', {
        smartAccountAddress: newSmartAccount.address,
        connectedEOA: address,
        chainId: publicClient.chain.id,
      });

      setState((prev) => ({
        ...prev,
        address: newSmartAccount.address,
        instance: newSmartAccount,
      }));
    } catch (err) {
      console.error('Error creating smart account:', err);
      const error = err instanceof Error ? err : new Error('Failed to create smart account');

      setState((prev) => ({ ...prev, error }));

      const errorMessage = error.message.toLowerCase();
      const isUserRejection =
        errorMessage.includes('reject') ||
        errorMessage.includes('denied') ||
        errorMessage.includes('cancelled');
      const isPendingRequest = errorMessage.includes('already pending');
      const isSigningError =
        errorMessage.includes('does not support signmessage') ||
        errorMessage.includes('does not support signtypeddata');

      if (isPendingRequest) {
        toast({
          title: 'Request Already Pending',
          description: 'Please check MetaMask and respond to the existing request.',
          variant: 'destructive',
        });
      } else if (isSigningError) {
        toast({
          title: 'Wallet Not Compatible',
          description: 'Your wallet does not support required signing methods.',
          variant: 'destructive',
        });
        setState((prev) => ({ ...prev, isWalletCompatible: false }));
      } else {
        toast({
          title: isUserRejection ? 'Request Rejected' : 'Smart Account Creation Failed',
          description: isUserRejection ? 'You rejected the signature request.' : error.message,
          variant: 'destructive',
        });
      }
    } finally {
      setState((prev) => ({ ...prev, isCreating: false }));
    }
  };

  return {
    smartAccountAddress: state.address,
    smartAccount: state.instance,
    isCreatingSmartAccount: state.isCreating,
    error: state.error,
    isWalletCompatible: state.isWalletCompatible,
    isMetaMask: state.isMetaMask,
    createSmartAccount,
    publicClient,
  };
}
