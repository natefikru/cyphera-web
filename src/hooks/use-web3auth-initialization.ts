import { useState, useEffect } from 'react';
import { useWeb3AuthUser, useWeb3Auth } from '@web3auth/modal/react';

/**
 * Custom hook to track Web3Auth initialization state
 * This prevents the flash of unauthenticated content (FOUC) during initialization
 */
export function useWeb3AuthInitialization() {
  const [isInitializing, setIsInitializing] = useState(true);
  const [hasInitialized, setHasInitialized] = useState(false);

  // Safe Web3Auth hooks with error handling
  const { userInfo } = (() => {
    try {
      return useWeb3AuthUser();
    } catch (error) {
      console.warn('⚠️ Web3Auth user context not available');
      return { userInfo: null };
    }
  })();

  const { isConnected, status } = (() => {
    try {
      return useWeb3Auth();
    } catch (error) {
      console.warn('⚠️ Web3Auth context not available');
      return { isConnected: false, status: 'not_ready' };
    }
  })();

  useEffect(() => {
    let timeoutId: NodeJS.Timeout;

    // Web3Auth is considered initialized when:
    // 1. The status is ready (not 'not_ready' or 'initializing')
    // 2. We have a definitive authentication state
    const checkInitialization = () => {
      if (status === 'ready') {
        setIsInitializing(false);
        setHasInitialized(true);
        return;
      }

      // Fallback: After 3 seconds, consider initialization complete
      // This prevents infinite loading in edge cases
      if (!hasInitialized) {
        timeoutId = setTimeout(() => {
          console.log('🕐 Web3Auth initialization timeout reached, proceeding...');
          setIsInitializing(false);
          setHasInitialized(true);
        }, 3000);
      }
    };

    checkInitialization();

    return () => {
      if (timeoutId) {
        clearTimeout(timeoutId);
      }
    };
  }, [status, hasInitialized]);

  return {
    isInitializing,
    isAuthenticated: isConnected && !!userInfo,
    userInfo,
    isConnected,
    status,
  };
}

/**
 * Safe version of the Web3Auth hooks that handles context availability
 * @deprecated Use useWeb3AuthInitialization instead for better initialization tracking
 */
export function useSafeCustomerAuth() {
  try {
    const { userInfo } = useWeb3AuthUser();
    const { isConnected } = useWeb3Auth();
    return { userInfo, isConnected };
  } catch (error) {
    console.warn('⚠️ Web3Auth context not available');
    return { userInfo: null, isConnected: false };
  }
} 