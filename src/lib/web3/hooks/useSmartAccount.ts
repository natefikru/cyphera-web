import { useState, useEffect, useRef } from 'react';
import { useAccount, useWalletClient } from 'wagmi';
import { type Address, type SignableMessage } from 'viem';
import { useToast } from '@/components/ui/use-toast';
import { toMetaMaskSmartAccount, Implementation } from '@metamask-private/delegator-core-viem';
import { createPublicClient, http } from 'viem';
import { sepolia } from 'viem/chains';

interface UseSmartAccountReturn {
  smartAccountAddress: Address | null;
  isCreatingSmartAccount: boolean;
  error: Error | null;
  smartAccount: any | null;
  isWalletCompatible: boolean;
  isMetaMask: boolean;
  createSmartAccount: () => Promise<void>;
  shouldCreateSmartAccount: boolean;
}

// Create a public client for interacting with the blockchain
const publicClient = createPublicClient({
  chain: sepolia,
  transport: http(),
});

export function useSmartAccount(): UseSmartAccountReturn {
  const { address, isConnected } = useAccount();
  const { data: walletClient } = useWalletClient();
  const [smartAccountAddress, setSmartAccountAddress] = useState<Address | null>(null);
  const [smartAccount, setSmartAccount] = useState<any | null>(null);
  const [isCreatingSmartAccount, setIsCreatingSmartAccount] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [isWalletCompatible, setIsWalletCompatible] = useState(true);
  const [isMetaMask, setIsMetaMask] = useState(false);
  const [shouldCreateSmartAccount, setShouldCreateSmartAccount] = useState(false);
  const { toast } = useToast();
  const creationAttemptRef = useRef(false);
  const pendingRequestRef = useRef(false);
  const recoveryAttemptedRef = useRef(false);

  // Function to save smart account address to local storage
  const saveSmartAccountAddress = (address: Address) => {
    try {
      if (typeof window !== 'undefined' && address) {
        window.localStorage.setItem('cyphera-smart-account-address', address);
        window.localStorage.setItem('cyphera-wallet-address', address as string);
      }
    } catch (err) {
      console.error('Failed to save smart account address to local storage:', err);
    }
  };

  // Helper function to create account adapter
  const createAccountAdapter = (walletAddress: Address, client: any) => {
    if (!client) return null;

    return {
      address: walletAddress,
      async signMessage(params: { message: SignableMessage }) {
        return client.signMessage(params);
      },
      async signTypedData(params: any) {
        return client.signTypedData(params);
      },
    };
  };

  // Function to recover smart account from address
  const recoverSmartAccount = async (savedAddress: Address) => {
    if (
      !isConnected ||
      !address ||
      !walletClient ||
      !savedAddress ||
      recoveryAttemptedRef.current
    ) {
      return null;
    }

    recoveryAttemptedRef.current = true;

    try {
      // Create a custom account adapter for the current wallet
      const accountAdapter = createAccountAdapter(address, walletClient);

      if (!accountAdapter) {
        return null;
      }

      // Create the smart account using the MetaMask delegation toolkit with our adapter
      const recoveredSmartAccount = await toMetaMaskSmartAccount({
        client: publicClient,
        implementation: Implementation.Hybrid,
        deployParams: [address, [], [], []],
        deploySalt: '' as `0x${string}`, // Static empty salt as specified
        signatory: { account: accountAdapter },
      });

      return recoveredSmartAccount;
    } catch (err) {
      console.error('Failed to recover smart account:', err);
      return null;
    }
  };

  // Initialize smart account address from local storage if available
  useEffect(() => {
    if (!isConnected || smartAccountAddress || !walletClient) return;

    try {
      if (typeof window !== 'undefined') {
        const savedAddress = window.localStorage.getItem('cyphera-smart-account-address');

        if (savedAddress && savedAddress.startsWith('0x')) {
          setSmartAccountAddress(savedAddress as Address);

          // Also attempt to recover the smart account object
          recoverSmartAccount(savedAddress as Address).then((recoveredAccount) => {
            if (recoveredAccount) {
              setSmartAccount(recoveredAccount);
            }
          });
        }
      }
    } catch (err) {
      console.error('Failed to restore smart account address from local storage:', err);
    }
  }, [isConnected, smartAccountAddress, walletClient]);

  // Check if the wallet is MetaMask and supports required signing methods
  useEffect(() => {
    if (!isConnected || !walletClient) return;

    try {
      // Check if the wallet is MetaMask
      const checkIsMetaMask =
        typeof window !== 'undefined' &&
        typeof window.ethereum !== 'undefined' &&
        window.ethereum.isMetaMask;

      setIsMetaMask(checkIsMetaMask);

      // Check if the wallet client has the required signing methods
      const hasSignMessage = typeof walletClient.signMessage === 'function';
      const hasSignTypedData = typeof walletClient.signTypedData === 'function';

      setIsWalletCompatible(hasSignMessage && hasSignTypedData && checkIsMetaMask);

      if (!checkIsMetaMask) {
        console.warn('Connected wallet is not MetaMask. Smart account creation requires MetaMask.');
        toast({
          title: 'MetaMask Required',
          description:
            'Please connect with MetaMask to create a smart account and subscribe to the product.',
          variant: 'destructive',
        });
      } else if (!hasSignMessage || !hasSignTypedData) {
        console.warn(
          'MetaMask does not support required signing methods for smart account creation'
        );
        toast({
          title: 'MetaMask Configuration Issue',
          description:
            'Your wallet does not support required signing methods. This may happen with hardware wallets or certain wallet types.',
          variant: 'destructive',
        });
      }
    } catch (error) {
      console.error('Error checking wallet compatibility:', error);
      setIsWalletCompatible(false);
    }
  }, [isConnected, walletClient, toast]);

  // Function to manually create a smart account
  const createSmartAccount = async () => {
    if (
      !isConnected ||
      !address ||
      !isWalletCompatible ||
      !isMetaMask ||
      smartAccountAddress ||
      isCreatingSmartAccount ||
      pendingRequestRef.current ||
      !walletClient
    ) {
      return;
    }

    try {
      pendingRequestRef.current = true;
      setIsCreatingSmartAccount(true);
      setError(null);

      // Create a custom account adapter that uses the wallet client for signing
      const accountAdapter = createAccountAdapter(address, walletClient);

      if (!accountAdapter) {
        throw new Error('Failed to create account adapter');
      }

      // Create the smart account using the MetaMask delegation toolkit with our adapter
      const newSmartAccount = await toMetaMaskSmartAccount({
        client: publicClient,
        implementation: Implementation.Hybrid,
        deployParams: [address, [], [], []],
        deploySalt: '' as `0x${string}`, // Static empty salt as specified
        signatory: { account: accountAdapter },
      });

      // Set the smart account address and the smart account object
      setSmartAccountAddress(newSmartAccount.address);
      setSmartAccount(newSmartAccount);

      // Save the smart account address to local storage
      saveSmartAccountAddress(newSmartAccount.address);

      pendingRequestRef.current = false;
    } catch (err) {
      console.error('Error creating smart account:', err);
      const error = err instanceof Error ? err : new Error('Failed to create smart account');
      setError(error);

      // Check if the error is related to user rejection or pending request
      const errorMessage = error.message;
      const isUserRejection =
        errorMessage.toLowerCase().includes('reject') ||
        errorMessage.toLowerCase().includes('denied') ||
        errorMessage.toLowerCase().includes('cancelled');
      const isPendingRequest = errorMessage.toLowerCase().includes('already pending');
      const isSignMessageError = errorMessage
        .toLowerCase()
        .includes('does not support signmessage');
      const isSignTypedDataError = errorMessage
        .toLowerCase()
        .includes('does not support signtypeddata');

      if (isPendingRequest) {
        toast({
          title: 'Request Already Pending',
          description:
            'A MetaMask request is already pending. Please check your MetaMask extension and respond to the existing request.',
          variant: 'destructive',
        });

        // Wait a bit and try again
        setTimeout(() => {
          pendingRequestRef.current = false;
        }, 3000);
      } else if (isSignMessageError || isSignTypedDataError) {
        toast({
          title: 'Wallet Not Compatible',
          description:
            'Your wallet does not support required signing methods. This may happen with hardware wallets or certain wallet types.',
          variant: 'destructive',
        });
        setIsWalletCompatible(false);
      } else {
        toast({
          title: isUserRejection ? 'Request Rejected' : 'Smart Account Creation Failed',
          description: isUserRejection
            ? 'You rejected the signature request. Please approve the request to create a smart account.'
            : errorMessage,
          variant: 'destructive',
        });
      }
    } finally {
      setIsCreatingSmartAccount(false);
      pendingRequestRef.current = false;
    }
  };

  useEffect(() => {
    // Reset state when disconnected
    if (!isConnected) {
      setSmartAccountAddress(null);
      setSmartAccount(null);
      setIsWalletCompatible(true); // Reset compatibility check when disconnected
      setIsMetaMask(false); // Reset MetaMask check when disconnected
      creationAttemptRef.current = false;
      pendingRequestRef.current = false;
      recoveryAttemptedRef.current = false;
      setShouldCreateSmartAccount(false);
      return;
    }

    // Don't auto-create smart account anymore - wait for explicit user action
    // This prevents the automatic signMessage request that was causing errors
  }, [isConnected]);

  return {
    smartAccountAddress,
    isCreatingSmartAccount,
    error,
    smartAccount,
    isWalletCompatible,
    isMetaMask,
    createSmartAccount,
    shouldCreateSmartAccount,
  };
}
