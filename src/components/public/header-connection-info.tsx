'use client';

import { useAccount } from 'wagmi';
import { useNetworkContext } from '@/contexts/network-context';
import { Badge } from '@/components/ui/badge';
import dynamic from 'next/dynamic';

// Dynamically import the ConnectWalletButton with SSR disabled
const ConnectWalletButton = dynamic(
  () => import('@/components/public/connect-wallet-button').then((mod) => mod.ConnectWalletButton),
  { ssr: false }
);

export function HeaderConnectionInfo() {
  const { isConnected } = useAccount();
  const { currentNetwork } = useNetworkContext();

  return (
    <div className="flex items-center gap-2">
      {isConnected && currentNetwork && (
        <Badge variant="outline" className="hidden sm:inline-flex">
          {' '}
          {/* Hide on small screens initially */}
          {currentNetwork.name}
        </Badge>
      )}
      <div className="inline-block w-48">
        {' '}
        {/* Maintain width for button */}
        <ConnectWalletButton />
      </div>
    </div>
  );
}
