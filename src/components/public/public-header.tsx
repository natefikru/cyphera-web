'use client';

import React from 'react';
import { Button } from '@/components/ui/button';
import { useWeb3AuthUser, useWeb3Auth, useWeb3AuthConnect } from '@web3auth/modal/react';
import { CustomerWalletDropdown } from './customer-wallet-dropdown';
import { useRouter } from 'next/navigation';

interface PublicHeaderProps {
  onLoginSuccess?: (customerData: any) => void;
}

// Safe Web3Auth user hook
function useSafeCustomerAuth() {
  try {
    const { userInfo } = useWeb3AuthUser();
    const { isConnected } = useWeb3Auth();
    const { connect } = useWeb3AuthConnect();
    return { userInfo, isConnected, connect };
  } catch (error) {
    console.warn('⚠️ Web3Auth context not available');
    return { userInfo: null, isConnected: false, connect: null };
  }
}

export function PublicHeader({ onLoginSuccess }: PublicHeaderProps) {
  const router = useRouter();
  const { userInfo, isConnected, connect } = useSafeCustomerAuth();

  const handleLoginClick = async () => {
    try {
      if (connect) {
        console.log('🔄 Starting Web3Auth connection...');
        await connect();
        console.log('✅ Web3Auth connection initiated');
      } else {
        console.warn('⚠️ Web3Auth connect function not available');
      }
    } catch (error) {
      console.error('❌ Web3Auth connection failed:', error);
    }
  };



  return (
    <>
      <header className="bg-white dark:bg-neutral-900 border-b border-neutral-200 dark:border-neutral-700 px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          {/* Logo */}
          <div className="flex items-center">
            {isConnected && userInfo ? (
              <button
                onClick={() => router.push('/customers/dashboard')}
                className="text-2xl font-bold bg-gradient-to-r from-purple-600 to-blue-600 bg-clip-text text-transparent hover:opacity-80 transition-opacity cursor-pointer"
              >
                Cyphera
              </button>
            ) : (
              <h1 className="text-2xl font-bold bg-gradient-to-r from-purple-600 to-blue-600 bg-clip-text text-transparent">
                Cyphera
              </h1>
            )}
          </div>

          {/* Auth Buttons */}
          <div className="flex items-center gap-4">
            {isConnected && userInfo ? (
              // User is logged in - show wallet dropdown
              <CustomerWalletDropdown />
            ) : (
              // User is not logged in
              <div className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleLoginClick}
                  className="text-gray-600 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200"
                >
                  Log In
                </Button>
                <Button
                  size="sm"
                  onClick={handleLoginClick}
                  className="bg-purple-600 hover:bg-purple-700 text-white"
                >
                  Sign Up
                </Button>
              </div>
            )}
          </div>
        </div>
      </header>


    </>
  );
} 