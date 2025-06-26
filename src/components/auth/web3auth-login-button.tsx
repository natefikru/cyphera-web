'use client';

import { Button } from '@/components/ui/button';
import { useWeb3AuthConnect } from '@web3auth/modal/react';
import { Loader2 } from 'lucide-react';

interface Web3AuthLoginButtonProps {
  className?: string;
  variant?: 'default' | 'outline' | 'ghost';
  size?: 'default' | 'sm' | 'lg' | 'icon';
  children?: React.ReactNode;
}

export function Web3AuthLoginButton({
  className,
  variant = 'default',
  size = 'default',
  children,
}: Web3AuthLoginButtonProps) {
  const { connect, loading: isLoading, isConnected } = useWeb3AuthConnect();

  const handleClick = async () => {
    if (!isConnected) {
      await connect();
    }
  };

  if (isConnected) {
    return (
      <Button variant={variant} size={size} className={className} disabled>
        Already Connected
      </Button>
    );
  }

  return (
    <Button
      variant={variant}
      size={size}
      className={className}
      onClick={handleClick}
      disabled={isLoading}
    >
      {isLoading ? (
        <>
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          Connecting...
        </>
      ) : (
        children || 'Connect Wallet'
      )}
    </Button>
  );
}
