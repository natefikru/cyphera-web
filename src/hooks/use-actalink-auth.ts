import { useState } from 'react';
import { useAccount, useSignMessage } from 'wagmi';
import { SiweMessage } from 'siwe';
import { useToast } from '@/components/ui/use-toast';
import { getNonce, checkUserExists, actaLinkAuthenticate } from '@/app/actions/actalink';

interface UseActaLinkAuthProps {
  chainId: number;
  onSuccess?: (response: { data: any; cookie: string | null }) => void;
  onError?: (error: Error) => void;
}

export function useActaLinkAuth({ chainId, onSuccess, onError }: UseActaLinkAuthProps) {
  const { address } = useAccount();
  const { signMessageAsync } = useSignMessage();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);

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

  const handleAuth = async () => {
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
      // Step 1: Get nonce from server
      const nonce = await getNonce();

      // Step 2: Check if user exists through server
      const exists = await checkUserExists(address);

      // Step 3: Create and sign SIWE message (client-side)
      const message = createSiweMessage(address, nonce);

      const signature = await signMessageAsync({ message });

      // Step 4: Send to server for authentication
      const response = await actaLinkAuthenticate(
        {
          address,
          message,
          signature,
          nonce,
        },
        exists
      );
      onSuccess?.({ data: response.message, cookie: response.cookie });
    } catch (error) {
      console.error('ActaLink auth failed:', error);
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
    handleAuth,
    isLoading,
  };
}
