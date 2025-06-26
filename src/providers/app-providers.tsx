'use client';

import { Web3Provider } from '@/components/providers/web3-provider';
import { CircleSDKProvider } from '@/providers/circle-sdk-provider';
import Provider from '@/components/provider';
import { Toaster } from '@/components/ui/toaster';
import { ReactNode } from 'react';

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <Provider>
      <Web3Provider>
        <CircleSDKProvider>
          {children}
          <Toaster />
        </CircleSDKProvider>
      </Web3Provider>
    </Provider>
  );
}
