import { useState, useEffect, useCallback } from 'react';
import { useWeb3Auth } from '@web3auth/modal/react';
import { useAccount } from 'wagmi';
import { type Address } from 'viem';

// Types for Web3Auth Smart Account
interface Web3AuthSmartAccountState {
  smartAccountAddress: Address | null;
  isSmartAccountReady: boolean;
  isLoading: boolean;
  error: Error | null;
}

interface UseWeb3AuthSmartAccountReturn extends Web3AuthSmartAccountState {
  refreshSmartAccount: () => Promise<void>;
}

/**
 * Hook to access Web3Auth embedded smart account instances
 * Web3Auth automatically provides smart accounts transparently through Wagmi hooks
 * When Web3Auth is configured with smart accounts, useAccount() returns the smart account address
 * and useSendTransaction() works with the smart account automatically
 */
export function useWeb3AuthSmartAccount(): UseWeb3AuthSmartAccountReturn {
  const { web3Auth, isConnected: isWeb3AuthConnected } = (() => {
    try {
      return useWeb3Auth();
    } catch (error) {
      console.warn('⚠️ Web3Auth context not available');
      return { web3Auth: null, isConnected: false };
    }
  })();

  const { address: wagmiAddress, isConnected: isWagmiConnected } = useAccount();

  const [state, setState] = useState<Web3AuthSmartAccountState>({
    smartAccountAddress: null,
    isSmartAccountReady: false,
    isLoading: false,
    error: null,
  });

  const refreshSmartAccount = useCallback(async () => {
    if (state.isLoading) return;

    try {
      setState(prev => ({ ...prev, isLoading: true, error: null }));

      if (!web3Auth || !isWeb3AuthConnected || !isWagmiConnected) {
        console.log('🔍 Web3Auth smart account requirements not met:', {
          hasWeb3Auth: !!web3Auth,
          isWeb3AuthConnected,
          isWagmiConnected,
        });
        
        setState({
          smartAccountAddress: null,
          isSmartAccountReady: false,
          isLoading: false,
          error: null,
        });
        return;
      }

      console.log('[DEBUG useWeb3AuthSmartAccount] Web3Auth connected, checking smart account...');
      
      // With Web3Auth smart account config, the wagmiAddress IS the smart account address
      if (wagmiAddress) {
        console.log('[DEBUG useWeb3AuthSmartAccount] ✅ Smart account address found:', wagmiAddress);
        
        setState({
          smartAccountAddress: wagmiAddress,
          isSmartAccountReady: true,
          isLoading: false,
          error: null,
        });
        
        console.log('[DEBUG useWeb3AuthSmartAccount] Smart account ready:', { 
          smartAccountAddress: wagmiAddress 
        });
      } else {
        console.log('[DEBUG useWeb3AuthSmartAccount] ❌ No address found from Wagmi');
        setState({
          smartAccountAddress: null,
          isSmartAccountReady: false,
          isLoading: false,
          error: new Error('Smart account address not available'),
        });
      }
    } catch (error) {
      console.error('[DEBUG useWeb3AuthSmartAccount] Error accessing smart account:', error);
      setState({
        smartAccountAddress: null,
        isSmartAccountReady: false,
        isLoading: false,
        error: error as Error,
      });
    }
  }, [web3Auth, isWeb3AuthConnected, isWagmiConnected, wagmiAddress, state.isLoading]);

  // Auto-refresh smart account when Web3Auth connects
  useEffect(() => {
    if (isWeb3AuthConnected && isWagmiConnected && !state.isSmartAccountReady && !state.isLoading) {
      console.log('🔄 Auto-refreshing Web3Auth smart account...');
      refreshSmartAccount();
    }
  }, [isWeb3AuthConnected, isWagmiConnected, state.isSmartAccountReady, state.isLoading, refreshSmartAccount]);

  // Reset state when disconnected
  useEffect(() => {
    if (!isWeb3AuthConnected || !isWagmiConnected) {
      setState({
        smartAccountAddress: null,
        isSmartAccountReady: false,
        isLoading: false,
        error: null,
      });
    }
  }, [isWeb3AuthConnected, isWagmiConnected]);

  return {
    ...state,
    refreshSmartAccount,
  };
} 