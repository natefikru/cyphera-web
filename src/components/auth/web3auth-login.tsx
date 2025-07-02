"use client";

import { useWeb3AuthConnect, useWeb3AuthDisconnect, useWeb3AuthUser, useWeb3Auth } from "@web3auth/modal/react";
import { useAccount } from "wagmi";
import { useEffect, useState } from "react";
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

  // Always call hooks in the same order - safe to call here since this component only renders client-side
  const { connect, isConnected } = useWeb3AuthConnect();
  const { disconnect } = useWeb3AuthDisconnect();
  const { userInfo } = useWeb3AuthUser();
  const { web3Auth } = useWeb3Auth(); // Get the Web3Auth instance
  const { address: wagmiAddress } = useAccount(); // Get wallet address from wagmi (might be null)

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

  // Auto-signin when connected (but not if we just logged out)
  useEffect(() => {
    if (isConnected && userInfo && walletAddress && !justLoggedOut) {
      setTimeout(async () => {
        await handleSignin();
      }, 500);
    } else if (isConnected && userInfo && !walletAddress && !justLoggedOut) {
      // Wallet is connected but address not available yet - wait a bit longer
      console.log('⏳ Waiting for wallet address to be available...');
      setTimeout(() => {
        if (!walletAddress) {
          console.warn('⚠️ Wallet address still not available after additional wait');
        }
      }, 2000);
    }
  }, [isConnected, userInfo, walletAddress]);

  const handleSignin = async () => {
    if (isProcessing) return; // Prevent double processing
    
    try {
      setIsProcessing(true);
      const rawUserInfo = userInfo as any;
      const accessToken = rawUserInfo?.idToken;
      
      if (!accessToken) {
        throw new Error("No JWT token available");
      }

      if (!walletAddress) {
        throw new Error("No wallet address available");
      }
      
      const ownerWeb3AuthId = userInfo?.email || "unknown";
      
      // Prepare wallet data matching CreateWalletRequest structure
      const walletData = {
        wallet_type: "web3auth",
        wallet_address: walletAddress,
        network_type: "evm",
        nickname: "Cyphera Crypto Wallet",
        is_primary: true,
        verified: true,
        metadata: {
          created_via: "web3auth",
          connector_name: "web3auth",
          user_email: userInfo?.email,
        },
      };

      console.log('🔐 Signing in with Web3Auth wallet:', {
        address: walletAddress,
        wallet_type: walletData.wallet_type,
      });

      const accountData: AccountRequest = {
        name: userInfo?.name || "Unknown User",
        account_type: AccountType.MERCHANT,
        business_name: userInfo?.name || userInfo?.email?.split('@')[0] || "Unknown Business",
        website_url: (userInfo as any)?.profileImage,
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
      
      if (hasFinishedOnboarding === true) {
        router.push(redirectTo || '/dashboard');
      } else {
        router.push('/onboarding');
      }
      
    } catch (error) {
      console.error("❌ Signin failed:", error);
      setIsProcessing(false); // Reset processing state on error
    }
  };

  const handleLogout = async () => {
    try {
      // Set the temporary logout flag
      justLoggedOut = true;
      
      await fetch('/api/auth/logout', { method: 'POST' });
      await disconnect();
      setWeb3AuthAddress(null); // Clear the address
      router.push('/');
    } catch (error) {
      console.error("❌ Logout failed:", error);
      justLoggedOut = true;
      setWeb3AuthAddress(null);
      router.push('/');
    }
  };

  const handleManualConnect = async () => {
    // Clear the logout flag and connect
    justLoggedOut = false;
    setShouldShowModal(false);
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