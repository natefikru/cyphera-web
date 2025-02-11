import { useState } from 'react';
import { useAccount, useSignMessage } from 'wagmi';
import { SiweMessage } from 'siwe';
import { createActaLinkClient } from '@/services/actalink/api';
import { useToast } from '@/components/ui/use-toast';

interface UseActaLinkAuthProps {
  chainId: number;
  onSuccess?: (message: string) => void;
  onError?: (error: Error) => void;
}

export function useActaLinkAuth({ chainId, onSuccess, onError }: UseActaLinkAuthProps) {
  const { address } = useAccount();
  const { signMessageAsync } = useSignMessage();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);

  const actaLink = createActaLinkClient();

  const createSiweMessage = (address: string, nonce: string) => {
    const message = new SiweMessage({
      domain: 'billing.acta.link',
      address,
      statement: 'Sign in with Ethereum to Acta.',
      uri: 'https://billing.acta.link',
      version: '1',
      chainId,
      nonce,
    });

    return message.prepareMessage();
  };

  const handleAuth = async (type: 'register' | 'login') => {
    if (!address) {
      toast({
        title: 'Wallet Not Connected',
        description: 'Please connect your wallet first.',
        variant: 'destructive',
      });
      return;
    }

    if (!chainId) {
      toast({
        title: 'Chain Not Selected',
        description: 'Please select a blockchain network.',
        variant: 'destructive',
      });
      return;
    }

    setIsLoading(true);

    try {
      // Get nonce
      const nonce = await actaLink.getNonce();

      // Create and sign SIWE message
      const message = createSiweMessage(address, nonce);
      const signature = await signMessageAsync({ message });

      // Send to ActaLink
      const authMethod = type === 'register' ? actaLink.register : actaLink.login;
      const response = await authMethod({
        address,
        message,
        signature,
        nonce,
      });

      onSuccess?.(response.message);
      toast({
        title: 'Success',
        description: response.message,
      });
    } catch (error) {
      console.error(`ActaLink ${type} failed:`, error);
      const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred';
      onError?.(error as Error);
      toast({
        title: 'Authentication Failed',
        description: errorMessage,
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  return {
    register: () => handleAuth('register'),
    login: () => handleAuth('login'),
    isLoading,
  };
}
