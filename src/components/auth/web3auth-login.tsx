"use client";

import { useWeb3AuthConnect, useWeb3AuthUser, useWeb3Auth } from "@web3auth/modal/react";
import { useAccount } from "wagmi";
import { useEffect, useState, useCallback, useRef } from "react";
import { AccountRequest, AccountType } from "@/types/account";
import { useRouter } from 'next/navigation';

interface Web3AuthLoginProps {
  redirectTo?: string | null;
  autoConnect?: boolean;
}

// Global flag to prevent auto-connect immediately after logout (resets on page reload)
let justLoggedOut = false;

// Client-side only component that uses Web3Auth hooks
function Web3AuthLoginClient({ redirectTo, autoConnect = false }: Web3AuthLoginProps) {
  const router = useRouter();
  const [shouldShowModal, setShouldShowModal] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [web3AuthAddress, setWeb3AuthAddress] = useState<string | null>(null);
  const [hasValidSession, setHasValidSession] = useState<boolean | null>(null);
  const [signinAttempted, setSigninAttempted] = useState(false);
  
  // Ref to prevent multiple simultaneous signin attempts
  const signinInProgress = useRef(false);

  // Always call hooks in the same order - safe to call here since this component only renders client-side
  const { connect, isConnected } = useWeb3AuthConnect();
  const { userInfo } = useWeb3AuthUser();
  const { web3Auth } = useWeb3Auth(); // Get the Web3Auth instance
  const { address: wagmiAddress } = useAccount(); // Get wallet address from wagmi (might be null)

  // Check for existing valid session
  useEffect(() => {
    async function checkSession() {
      try {
        const response = await fetch('/api/auth/me', {
          method: 'GET',
          credentials: 'include',
        });
        
        if (response.ok) {
          const sessionData = await response.json();
          setHasValidSession(!!sessionData?.user);
          console.log('✅ Valid session found:', !!sessionData?.user);
        } else {
          setHasValidSession(false);
          console.log('❌ No valid session found');
        }
      } catch (error) {
        console.warn('⚠️ Session check failed:', error);
        setHasValidSession(false);
      }
    }

    checkSession();
  }, []);

  // Get wallet address directly from Web3Auth provider when connected
  useEffect(() => {
    async function getWeb3AuthAddress() {
      if (isConnected && web3Auth?.provider) {
        try {
          // Get accounts directly from Web3Auth provider
          const accounts = await web3Auth.provider.request({
            method: "eth_accounts",
          }) as string[];
          
          if (accounts && Array.isArray(accounts) && accounts.length > 0) {
            console.log('🔗 Got wallet address from Web3Auth:', accounts[0]);
            setWeb3AuthAddress(accounts[0]);
          } else {
            console.warn('⚠️ No accounts found in Web3Auth provider');
          }
        } catch (error) {
          console.error('❌ Failed to get address from Web3Auth provider:', error);
        }
      } else if (!isConnected) {
        setWeb3AuthAddress(null);
      }
    }

    getWeb3AuthAddress();
  }, [isConnected, web3Auth?.provider]);

  // Use Web3Auth address as primary, fallback to Wagmi address
  const walletAddress = web3AuthAddress || wagmiAddress;

  // Auto-connect logic
  useEffect(() => {
    if (autoConnect && !isConnected && !justLoggedOut) {
      // Only auto-connect if we haven't just logged out
      connect().catch(error => {
        console.error("❌ Auto-connect failed:", error);
      });
    } else if (autoConnect && !isConnected && justLoggedOut) {
      // If we just logged out, show a manual login option instead
      setShouldShowModal(true);
    }
  }, [autoConnect, isConnected, connect]);

  const handleSignin = useCallback(async () => {
    // Prevent multiple simultaneous signin attempts
    if (signinInProgress.current || isProcessing) {
      console.log('🔄 Signin already in progress, skipping...');
      return;
    }
    
    try {
      signinInProgress.current = true;
      setIsProcessing(true);
      
      // Get the JWT token from Web3Auth
      let accessToken: string | null = null;
      
      // Try multiple methods to get the JWT token
      if (web3Auth?.provider) {
        try {
          // Method 1: Try to get user info with idToken from Web3Auth
          const web3AuthUserInfo = await web3Auth.getUserInfo();
          accessToken = (web3AuthUserInfo as any)?.idToken || null;
          console.log('🔍 Web3Auth getUserInfo result:', { hasIdToken: !!accessToken });
        } catch (error) {
          console.warn("⚠️ Could not get idToken from Web3Auth getUserInfo:", error);
        }
      }
      
      // Method 2: Fallback to userInfo from hook
      if (!accessToken) {
        const rawUserInfo = userInfo as Record<string, unknown>;
        accessToken = rawUserInfo?.idToken as string || null;
        console.log('🔍 Fallback userInfo result:', { hasIdToken: !!accessToken });
        
        // Debug: Log all available keys in userInfo
        console.log('🔍 Available userInfo keys:', Object.keys(rawUserInfo || {}));
        console.log('🔍 Full userInfo object:', rawUserInfo);
      }
      
      // For now, we'll proceed without JWT token if it's not available
      // The backend can handle merchant creation using Web3Auth metadata
      if (!accessToken) {
        console.warn("⚠️ No JWT token found, proceeding with Web3Auth metadata only");
        accessToken = "web3auth_no_token"; // Placeholder token
      }

      // Get wallet address - try multiple sources
      let currentWalletAddress = walletAddress;
      
      // If walletAddress is not available, try to get it directly from Web3Auth
      if (!currentWalletAddress && web3Auth?.provider) {
        try {
          console.log('🔍 Wallet address not available, trying to get it directly from Web3Auth...');
          const accounts = await web3Auth.provider.request({
            method: "eth_accounts",
          }) as string[];
          
          if (accounts && Array.isArray(accounts) && accounts.length > 0) {
            currentWalletAddress = accounts[0];
            console.log('✅ Got wallet address directly from Web3Auth provider:', currentWalletAddress);
          }
        } catch (error) {
          console.error('❌ Failed to get address directly from Web3Auth provider:', error);
        }
      }

      if (!currentWalletAddress) {
        console.error('❌ No wallet address available from any source:', {
          walletAddress,
          web3AuthAddress,
          wagmiAddress,
          hasProvider: !!web3Auth?.provider,
          isConnected,
        });
        throw new Error("No wallet address available from Web3Auth or Wagmi");
      }
      
      const ownerWeb3AuthId = userInfo?.email || "unknown";
      
      // Prepare wallet data matching CreateWalletRequest structure
      // Web3Auth automatically provides smart accounts when accountAbstractionConfig is configured
      const walletData = {
        wallet_type: "web3auth_smart_account", // Indicate this is a smart account
        wallet_address: currentWalletAddress,
        network_type: "evm",
        nickname: "Cyphera Smart Account Wallet",
        is_primary: true,
        verified: true,
        metadata: {
          created_via: "web3auth",
          connector_name: "web3auth",
          user_email: userInfo?.email,
          is_smart_account: true,
        },
      };

      console.log('🔐 Signing in with Web3Auth Smart Account:', {
        address: currentWalletAddress,
        wallet_type: walletData.wallet_type,
        is_smart_account: true,
      });

      const accountData: AccountRequest = {
        name: userInfo?.name || "Unknown User",
        account_type: AccountType.MERCHANT,
        business_name: userInfo?.name || userInfo?.email?.split('@')[0] || "Unknown Business",
        website_url: (userInfo as Record<string, unknown>)?.profileImage as string,
        support_email: userInfo?.email,
        wallet_data: walletData, // Include wallet data in the request
        metadata: {
          ownerWeb3AuthId: ownerWeb3AuthId,
          email: userInfo?.email,
          verifier: "google",
          verifierId: ownerWeb3AuthId,
          raw_userInfo: userInfo,
        }
      };

      const response = await fetch('/api/auth/signin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(accountData),
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || `HTTP ${response.status}`);
      }
      
      const signinResponse = await response.json();
      const hasFinishedOnboarding = signinResponse?.account?.finished_onboarding;
      
      // Mark that signin was attempted and successful
      setSigninAttempted(true);
      setHasValidSession(true);
      
      if (hasFinishedOnboarding === true) {
        router.push(redirectTo || '/dashboard');
      } else {
        router.push('/onboarding');
      }
      
    } catch (error) {
      console.error("❌ Signin failed:", error);
      setSigninAttempted(true); // Mark as attempted even on failure to prevent loops
      setHasValidSession(false);
    } finally {
      signinInProgress.current = false;
      setIsProcessing(false);
    }
  }, [walletAddress, web3Auth?.provider, userInfo, router, redirectTo, web3AuthAddress, wagmiAddress, isConnected, isProcessing]);

  // Auto-signin when connected (but not if we just logged out or already processing)
  useEffect(() => {
    const shouldAttemptSignin = (
      isConnected && 
      userInfo && 
      walletAddress && 
      !justLoggedOut && 
      !isProcessing && 
      !signinAttempted &&
      hasValidSession === false && // Only signin if we confirmed no valid session
      !signinInProgress.current
    );

    if (shouldAttemptSignin) {
      console.log('🔄 Auto-signin triggered - conditions met');
      // Add a small delay to prevent rapid firing
      const timeoutId = setTimeout(() => {
        handleSignin();
      }, 500);
      
      return () => clearTimeout(timeoutId);
    } else if (isConnected && userInfo && !walletAddress && !justLoggedOut && !isProcessing) {
      // Wallet is connected but address not available yet - wait a bit longer
      console.log('⏳ Waiting for wallet address to be available...');
    } else if (hasValidSession === true) {
      console.log('✅ Valid session exists, skipping auto-signin');
      // Redirect to appropriate page if we have a valid session
      const timeoutId = setTimeout(() => {
        router.push(redirectTo || '/dashboard');
      }, 100);
      
      return () => clearTimeout(timeoutId);
    }
  }, [isConnected, userInfo, walletAddress, handleSignin, isProcessing, signinAttempted, hasValidSession, redirectTo, router]);

  const handleManualConnect = async () => {
    // Clear the logout flag and connect
    justLoggedOut = false;
    setShouldShowModal(false);
    setSigninAttempted(false); // Reset signin attempt flag
    setHasValidSession(null); // Reset session state
    try {
      await connect();
    } catch (error) {
      console.error("❌ Manual connect failed:", error);
    }
  };

  // Show manual login button if we just logged out
  if (shouldShowModal) {
    return (
      <div className="text-center py-12">
        <button 
          onClick={handleManualConnect}
          className="px-6 py-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-lg font-medium hover:from-blue-700 hover:to-purple-700 transition-all duration-200 shadow-lg hover:shadow-xl"
        >
          Sign In with Web3Auth
        </button>
      </div>
    );
  }

  // Show loading state when processing signin
  if (isProcessing) {
    return (
      <div className="text-center py-12">
        <div className="flex flex-col items-center space-y-4">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600"></div>
          <p className="text-gray-600">Setting up your Cyphera wallet...</p>
        </div>
      </div>
    );
  }

  // Show loading state when connected but waiting for address
  if (isConnected && userInfo && !walletAddress) {
    return (
      <div className="text-center py-12">
        <div className="flex flex-col items-center space-y-4">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
          <p className="text-gray-600">Connecting your wallet...</p>
        </div>
      </div>
    );
  }

  // Show loading state while checking session
  if (hasValidSession === null) {
    return (
      <div className="text-center py-12">
        <div className="flex flex-col items-center space-y-4">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600"></div>
          <p className="text-gray-600">Checking authentication...</p>
        </div>
      </div>
    );
  }

  // Return nothing - let Web3Auth modal handle the UI
  return null;
}

// Main component that handles SSR safety
export function Web3AuthLogin({ redirectTo, autoConnect = false }: Web3AuthLoginProps) {
  const [isClient, setIsClient] = useState(false);

  // Client-side check to prevent SSR issues
  useEffect(() => {
    setIsClient(true);
  }, []);

  // Don't render anything on server-side
  if (!isClient) {
    return (
      <div className="text-center py-12">
        <div className="flex flex-col items-center space-y-4">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600"></div>
          <p className="text-gray-600">Loading Web3Auth...</p>
        </div>
      </div>
    );
  }

  // Render the client-side component that can safely use Web3Auth hooks
  return <Web3AuthLoginClient redirectTo={redirectTo} autoConnect={autoConnect} />;
}

export function getAuthState() {
  return {
    justLoggedOut
  };
}

export function setLogoutFlag() {
  justLoggedOut = true;
} 