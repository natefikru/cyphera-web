import { useState, useEffect } from 'react';
import { useAccount, useWalletClient, usePublicClient } from 'wagmi';
import { type Address, type PublicClient, type WalletClient } from 'viem';
import { erc7715ProviderActions } from '@metamask/delegation-toolkit/experimental';
import { useToast } from '@/components/ui/use-toast';

// Types
interface PermissionsWalletState {
  eoaAddress: Address | null;
  erc7715WalletClient: WalletClient | null;
  isLoading: boolean;
  error: Error | null;
  isWalletCompatible: boolean;
  isMetaMask: boolean;
}

// Renaming this interface for clarity with the hook's new name
interface UseWalletPermissionsReturn {
  eoaAddress: Address | null;
  erc7715WalletClient: WalletClient | null;
  isLoadingPermissionsWallet: boolean; // This name is still relevant
  error: Error | null;
  isWalletCompatible: boolean;
  isMetaMask: boolean;
  publicClient: PublicClient | undefined;
}

/**
 * @hook useWalletPermissions
 * Provides the connected EOA (Externally Owned Account) address, an EIP-7715 capable wallet client,
 * and wallet compatibility information (MetaMask presence, general compatibility).
 * This hook is designed to support EIP-7715 permission requests directly from an EOA,
 * aligning with flows like EIP-7702 where EOAs can gain smart contract wallet-like capabilities.
 */
export function useWalletPermissions(): UseWalletPermissionsReturn {
  // Renamed hook function
  const { address, isConnected } = useAccount();
  const { data: walletClient } = useWalletClient();
  const { toast } = useToast();
  const publicClient = usePublicClient();

  const [state, setState] = useState<PermissionsWalletState>({
    eoaAddress: null,
    erc7715WalletClient: null,
    isLoading: false,
    error: null,
    isWalletCompatible: true,
    isMetaMask: false,
  });

  useEffect(() => {
    if (!isConnected || !walletClient) {
      setState((prev) => ({
        ...prev,
        isMetaMask: false,
        isWalletCompatible: true,
        erc7715WalletClient: null,
        eoaAddress: null,
        isLoading: false, // Ensure loading is false when disconnected
      }));
      return;
    }

    const checkWallet = async () => {
      setState((prev) => ({ ...prev, isLoading: true, error: null })); // Set loading true at the start

      const isMetaMask =
        typeof window !== 'undefined' &&
        typeof window.ethereum !== 'undefined' &&
        window.ethereum.isMetaMask;

      const hasSignMessage = typeof walletClient.signMessage === 'function';
      const isCompatible = hasSignMessage && isMetaMask;

      setState((prev) => ({
        ...prev,
        isMetaMask,
        isWalletCompatible: isCompatible,
        eoaAddress: address ?? null,
      }));

      if (!isMetaMask) {
        toast({
          title: 'MetaMask Required',
          description: 'Please connect with MetaMask to use EIP-7715 permissions.',
          variant: 'destructive',
        });
        setState((prev) => ({ ...prev, isLoading: false, erc7715WalletClient: null }));
        return;
      }
      if (!isCompatible && isMetaMask) {
        toast({
          title: 'Wallet May Not Be Fully Compatible',
          description:
            'Your wallet may not fully support all required features for permissions. Ensure you are using an updated MetaMask version.',
          variant: 'destructive',
        });
        // Continue to attempt EIP-7715 client setup, as it might still work partially
      }

      try {
        if (walletClient) {
          const extendedClient = walletClient.extend(erc7715ProviderActions());
          setState((prev) => ({
            ...prev,
            erc7715WalletClient: extendedClient as WalletClient,
            isLoading: false,
          }));
        } else {
          // This case should ideally not be hit if isConnected and walletClient are true
          throw new Error('Wallet client is not available for EIP-7715 setup despite connection.');
        }
      } catch (err) {
        console.error('Error setting up EIP-7715 wallet client:', err);
        const error =
          err instanceof Error ? err : new Error('Failed to initialize permissions client');
        setState((prev) => ({ ...prev, error, isLoading: false, erc7715WalletClient: null }));
        toast({
          title: 'Permissions Client Error',
          description: error.message,
          variant: 'destructive',
        });
      }
    };

    checkWallet();
  }, [isConnected, walletClient, address, toast]);

  useEffect(() => {
    if (!isConnected) {
      // Reset state more comprehensively on disconnect
      setState({
        eoaAddress: null,
        erc7715WalletClient: null,
        isLoading: false,
        error: null,
        isWalletCompatible: true,
        isMetaMask: false,
      });
    }
  }, [isConnected]);

  return {
    eoaAddress: state.eoaAddress,
    erc7715WalletClient: state.erc7715WalletClient,
    isLoadingPermissionsWallet: state.isLoading, // isLoading from state maps to this
    error: state.error,
    isWalletCompatible: state.isWalletCompatible,
    isMetaMask: state.isMetaMask,
    publicClient,
  };
}
