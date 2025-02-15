import { useState } from 'react';
import { useAccount, useChainId } from 'wagmi';
import { useActaLinkAuth } from './use-actalink-auth';
import { useToast } from '@/components/ui/use-toast';

interface UseSubscriptionProps {
  onSuccess?: () => void;
  onError?: (error: Error) => void;
}

export function useSubscription({ onSuccess, onError }: UseSubscriptionProps = {}) {
  const { address, isConnected } = useAccount();
  const chainId = useChainId();
  const { toast } = useToast();
  const [isAuthenticating, setIsAuthenticating] = useState(false);

  const { handleAuth, isLoading: isActaLinkLoading } = useActaLinkAuth({
    chainId,
    onSuccess: ({ data, cookie }) => {
      console.log('Auth Success:', {
        data,
        cookie,
      });
      setIsAuthenticating(false);
      onSuccess?.();
    },
    onError: (error) => {
      setIsAuthenticating(false);
      onError?.(error);
    },
  });

  const handleLogin = async () => {
    if (!isConnected || !address) {
      toast({
        title: 'Wallet Not Connected',
        description: 'Please connect your wallet to login.',
        variant: 'destructive',
      });
      return;
    }

    setIsAuthenticating(true);
    await handleAuth();
  };

  return {
    handleLogin,
    isAuthenticating: isAuthenticating || isActaLinkLoading,
  };
}
