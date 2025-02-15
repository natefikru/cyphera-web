'use client';

import { Button } from '@/components/ui/button';
import { useWeb3Modal } from '@web3modal/wagmi/react';
import { useAccount, useDisconnect } from 'wagmi';
import { Loader2 } from 'lucide-react';
import { useState, useEffect } from 'react';

export function ConnectWalletButton() {
  const [mounted, setMounted] = useState(false);
  const { open } = useWeb3Modal();
  const { address, isConnecting } = useAccount();
  const { disconnect } = useDisconnect();

  useEffect(() => {
    setMounted(true);
  }, []);

  // During SSR and initial client-side render, return a loading state
  if (!mounted) {
    return <Button variant="outline">Loading...</Button>;
  }

  if (isConnecting) {
    return (
      <Button variant="outline" onClick={() => disconnect()}>
        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
        Connecting...
      </Button>
    );
  }

  if (address) {
    return (
      <Button variant="outline" onClick={() => disconnect()}>
        {`${address.slice(0, 6)}...${address.slice(-4)}`}
      </Button>
    );
  }

  return <Button onClick={() => open()}>Connect Wallet</Button>;
}
