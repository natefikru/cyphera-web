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

  const { isConnected, status, web3Auth } = (() => {
    try {
      return useWeb3Auth();
    } catch (error) {
      console.warn('⚠️ Web3Auth context not available');
      return { isConnected: false, status: 'not_ready', web3Auth: null };
    }
  })();

  useEffect(() => {
    let timeoutId: NodeJS.Timeout;

    console.log('🔍 Web3Auth Status:', {
      status,
      isConnected,
      hasUserInfo: !!userInfo,
      hasWeb3Auth: !!web3Auth,
    });

    // Web3Auth is considered initialized when:
    // 1. The status is ready (not 'not_ready' or 'initializing')
    // 2. We have a definitive authentication state
    const checkInitialization = () => {
      if (status === 'ready') {
        console.log('✅ Web3Auth ready, initialization complete');
        setIsInitializing(false);
        setHasInitialized(true);
        return;
      }

      if (status === 'connected' || status === 'disconnected') {
        console.log('✅ Web3Auth status definitive, initialization complete:', status);
        setIsInitializing(false);
        setHasInitialized(true);
        return;
      }

      // Give Web3Auth more time to initialize (increased from 3s to 8s)
      if (!hasInitialized) {
        timeoutId = setTimeout(() => {
          console.log(
            '🕐 Web3Auth initialization timeout reached after 8s, proceeding with status:',
            status
          );
          setIsInitializing(false);
          setHasInitialized(true);
        }, 8000);
      }
    };

    checkInitialization();

    return () => {
      if (timeoutId) {
        clearTimeout(timeoutId);
      }
    };
  }, [status, hasInitialized, isConnected, userInfo, web3Auth]);

  const isAuthenticated = isConnected && !!userInfo;

  console.log('🔍 useWeb3AuthInitialization result:', {
    isInitializing,
    isAuthenticated,
    hasUserInfo: !!userInfo,
    isConnected,
    status,
  });

  return {
    isInitializing,
    isAuthenticated,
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
