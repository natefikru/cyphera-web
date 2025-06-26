'use client';

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { Web3AuthNoModal } from '@web3auth/no-modal';
import { CHAIN_NAMESPACES, ADAPTER_NAMES } from '@web3auth/base';
import { OpenloginAdapter } from '@web3auth/openlogin-adapter';

interface Web3AuthContextValue {
  web3auth: Web3AuthNoModal | null;
  isConnected: boolean;
  connectWithProvider: (provider: SocialProvider) => Promise<void>;
  connectWithEmail: (email: string) => Promise<void>;
  connectWithSMS: (phone: string) => Promise<void>;
  logout: () => Promise<void>;
}

export type SocialProvider = 'google' | 'facebook' | 'twitter' | 'discord' | 'github';

const Web3AuthContext = createContext<Web3AuthContextValue | undefined>(undefined);

export const useWeb3Auth = () => {
  const ctx = useContext(Web3AuthContext);
  if (!ctx) throw new Error('useWeb3Auth must be used within Web3AuthNoModalProvider');
  return ctx;
};

export function Web3AuthNoModalProvider({ children }: { children: React.ReactNode }) {
  const [web3auth, setWeb3auth] = useState<Web3AuthNoModal | null>(null);
  const [isConnected, setIsConnected] = useState(false);

  // instantiate once on mount
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const init = async () => {
      try {
        const w3a = new Web3AuthNoModal({
          clientId: process.env.NEXT_PUBLIC_WEB3AUTH_CLIENT_ID || '',
          chainConfig: {
            chainNamespace: CHAIN_NAMESPACES.EIP155,
            chainId: '0x1', // default Ethereum mainnet – doesn't matter for social login
            rpcTarget: 'https://rpc.ankr.com/eth',
          },
        });

        const adapter = new OpenloginAdapter({
          adapterSettings: {
            uxMode: 'popup',
          },
        });
        w3a.configureAdapter(adapter);

        await w3a.init();
        setWeb3auth(w3a);
        setIsConnected(!!w3a.provider);
      } catch (err) {
        console.error('Web3Auth init error', err);
      }
    };

    init();
  }, []);

  // helper
  const login = useCallback(
    async (params: any) => {
      if (!web3auth) throw new Error('Web3Auth not ready');
      await web3auth.connectTo(ADAPTER_NAMES.OPENLOGIN, params);
      setIsConnected(true);
    },
    [web3auth]
  );

  const connectWithProvider = (provider: SocialProvider) => login({ loginProvider: provider });
  const connectWithEmail = (email: string) =>
    login({ loginProvider: 'email_passwordless', extraLoginOptions: { login_hint: email } });
  const connectWithSMS = (phone: string) =>
    login({ loginProvider: 'sms_passwordless', extraLoginOptions: { login_hint: phone } });

  const logout = useCallback(async () => {
    if (!web3auth) return;
    await web3auth.logout();
    setIsConnected(false);
  }, [web3auth]);

  const value: Web3AuthContextValue = {
    web3auth,
    isConnected,
    connectWithProvider,
    connectWithEmail,
    connectWithSMS,
    logout,
  };

  return <Web3AuthContext.Provider value={value}>{children}</Web3AuthContext.Provider>;
}
