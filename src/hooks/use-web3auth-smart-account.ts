import { useState, useEffect, useCallback, useMemo } from 'react';
import { useWeb3Auth } from '@web3auth/modal/react';
import { useAccount, usePublicClient } from 'wagmi';
import { type Address } from 'viem';
import { useNetworkContext } from '@/contexts/network-context';
import { isSmartAccountDeployed } from '@/lib/web3/utils/smart-account-deployment';
import { isPimlicoSupportedForChain } from '@/lib/web3/config/networks';

// Types for Web3Auth Smart Account
interface Web3AuthSmartAccountState {
  smartAccountAddress: Address | null;
  isSmartAccountReady: boolean;
  isLoading: boolean;
  error: Error | null;

  // Deployment state
  isDeployed: boolean | null; // null = unknown, true = deployed, false = not deployed
  isDeploying: boolean;
  deploymentError: Error | null;
  deploymentSupported: boolean; // Whether current network supports Pimlico deployment
}

interface UseWeb3AuthSmartAccountReturn extends Web3AuthSmartAccountState {
  refreshSmartAccount: () => Promise<void>;
  checkDeploymentStatus: () => Promise<boolean>;
  deploySmartAccount: () => Promise<void>;
}

/**
 * Hook to access Web3Auth embedded smart account instances with deployment functionality
 * Uses AccountAbstractionProvider for seamless smart account management
 */
export function useWeb3AuthSmartAccount(): UseWeb3AuthSmartAccountReturn {
  // Safe Web3Auth hooks - call directly to comply with React Hook rules
  let web3Auth: any = null;
  let isWeb3AuthConnected = false;

  try {
    const web3AuthResult = useWeb3Auth();
    web3Auth = web3AuthResult.web3Auth;
    isWeb3AuthConnected = web3AuthResult.isConnected;
  } catch {
    console.warn('⚠️ Web3Auth context not available');
  }

  const { address: wagmiAddress, isConnected: isWagmiConnected } = useAccount();
  const { currentNetwork } = useNetworkContext();
  const publicClient = usePublicClient();

  const [state, setState] = useState<Web3AuthSmartAccountState>({
    smartAccountAddress: null,
    isSmartAccountReady: false,
    isLoading: false,
    error: null,
    isDeployed: null,
    isDeploying: false,
    deploymentError: null,
    deploymentSupported: false,
  });

  // Check if deployment is supported on current network
  // Requires both network support AND AccountAbstractionProvider availability
  const deploymentSupported = useMemo(() => {
    if (!currentNetwork?.network.chain_id) return false;

    const networkSupported = isPimlicoSupportedForChain(currentNetwork.network.chain_id);
    const hasAAProvider = !!web3Auth?.accountAbstractionProvider;

    if (networkSupported && !hasAAProvider) {
      console.log(
        `ℹ️ Network ${currentNetwork.network.chain_id} supports AA but AccountAbstractionProvider not available`
      );
    }

    return networkSupported && hasAAProvider;
  }, [currentNetwork?.network.chain_id, web3Auth?.accountAbstractionProvider]);

  // Check deployment status with direct bytecode checking
  const checkDeploymentStatus = useCallback(async (): Promise<boolean> => {
    if (!state.smartAccountAddress || !currentNetwork || !publicClient) {
      return false;
    }

    try {
      console.log('🔍 Checking smart account deployment status via bytecode...');
      const isDeployed = await isSmartAccountDeployed(state.smartAccountAddress, publicClient);

      setState((prev) => ({ ...prev, isDeployed }));

      console.log(
        `✅ Smart account deployment status: ${isDeployed ? 'DEPLOYED' : 'NOT DEPLOYED'}`
      );
      return isDeployed;
    } catch (error) {
      console.error('❌ Failed to check deployment status:', error);
      setState((prev) => ({
        ...prev,
        isDeployed: false,
        deploymentError: error as Error,
      }));
      return false;
    }
  }, [state.smartAccountAddress, currentNetwork, publicClient]);

  // Deploy smart account using AccountAbstractionProvider
  const deploySmartAccount = useCallback(async (): Promise<void> => {
    if (!state.smartAccountAddress || !currentNetwork || !deploymentSupported) {
      throw new Error('Smart account deployment not available');
    }

    if (state.isDeploying) {
      console.log('⏳ Deployment already in progress...');
      return;
    }

    if (!web3Auth?.accountAbstractionProvider) {
      console.warn('⚠️ AccountAbstractionProvider not available - this usually means:');
      console.warn('  1. NEXT_PUBLIC_PIMLICO_API_KEY is missing');
      console.warn('  2. Account Abstraction configuration failed');
      console.warn('  3. Current network is not supported for AA');
      throw new Error('AccountAbstractionProvider not available. Check console for details.');
    }

    setState((prev) => ({
      ...prev,
      isDeploying: true,
      deploymentError: null,
    }));

    try {
      console.log('🚀 Starting smart account deployment via AccountAbstractionProvider...');

      // Check if already deployed first (safety check with bytecode)
      const alreadyDeployed = await checkDeploymentStatus();
      if (alreadyDeployed) {
        console.log('✅ Smart account is already deployed (verified via bytecode)');
        setState((prev) => ({ ...prev, isDeploying: false }));
        return;
      }

      // Use AccountAbstractionProvider to deploy smart account
      const bundlerClient = web3Auth.accountAbstractionProvider.bundlerClient;
      const smartAccount = web3Auth.accountAbstractionProvider.smartAccount;

      if (!bundlerClient || !smartAccount) {
        throw new Error(
          'BundlerClient or SmartAccount not available from AccountAbstractionProvider'
        );
      }

      console.log('🔄 Sending deployment transaction via bundler...');

      // Send a minimal self-transfer to trigger deployment
      // The AccountAbstractionProvider will automatically include deployment
      const userOpHash = await bundlerClient.sendUserOperation({
        account: smartAccount,
        calls: [
          {
            to: state.smartAccountAddress,
            value: BigInt(0), // 0 ETH self-transfer
            data: '0x', // No data needed
          },
        ],
      });

      console.log('✅ Deployment UserOperation sent:', userOpHash);

      // Wait for UserOperation receipt
      console.log('⏳ Waiting for UserOperation receipt...');
      const receipt = await bundlerClient.waitForUserOperationReceipt({
        hash: userOpHash,
        timeout: 120000, // 2 minutes timeout
      });

      console.log('📥 UserOperation confirmed:', receipt.receipt.transactionHash);

      // Verify deployment with bytecode check
      const verifyDeployed = await checkDeploymentStatus();
      if (!verifyDeployed) {
        console.warn('⚠️ UserOperation completed but bytecode check shows not deployed');
      }

      setState((prev) => ({
        ...prev,
        isDeploying: false,
        isDeployed: verifyDeployed,
        deploymentError: null,
      }));

      console.log('🎉 Smart account deployed successfully via AccountAbstractionProvider!');
    } catch (error) {
      console.error('❌ Smart account deployment failed:', error);

      let errorMessage = 'Smart account deployment failed';

      if (error instanceof Error) {
        if (error.message?.includes('User rejected')) {
          errorMessage = 'Deployment cancelled by user';
        } else if (error.message?.includes('insufficient funds')) {
          errorMessage = 'Insufficient funds for deployment. Please contact support.';
        } else if (error.message?.includes('timeout')) {
          errorMessage = 'Deployment transaction timed out';
        } else if (error.message?.includes('AccountAbstractionProvider not available')) {
          errorMessage = 'Smart account deployment not configured. Please check API keys.';
        } else {
          errorMessage = `Deployment failed: ${error.message}`;
        }
      }

      setState((prev) => ({
        ...prev,
        isDeploying: false,
        deploymentError: new Error(errorMessage),
      }));
      throw new Error(errorMessage);
    }
  }, [
    state.smartAccountAddress,
    state.isDeploying,
    currentNetwork,
    deploymentSupported,
    web3Auth?.accountAbstractionProvider,
    checkDeploymentStatus,
  ]);

  const refreshSmartAccount = useCallback(async () => {
    if (state.isLoading) return;

    try {
      setState((prev) => ({ ...prev, isLoading: true, error: null }));

      if (!web3Auth || !isWeb3AuthConnected || !isWagmiConnected) {
        console.log('🔍 Web3Auth smart account requirements not met:', {
          hasWeb3Auth: !!web3Auth,
          isWeb3AuthConnected,
          isWagmiConnected,
        });

        setState({
          smartAccountAddress: null,
          isSmartAccountReady: false,
          isLoading: false,
          error: null,
          isDeployed: null,
          isDeploying: false,
          deploymentError: null,
          deploymentSupported: false,
        });
        return;
      }

      console.log('[DEBUG useWeb3AuthSmartAccount] Web3Auth connected, checking smart account...');

      // With AccountAbstractionProvider, the wagmiAddress IS the smart account address
      if (wagmiAddress) {
        console.log(
          '[DEBUG useWeb3AuthSmartAccount] ✅ Smart account address found:',
          wagmiAddress
        );

        setState((prev) => ({
          ...prev,
          smartAccountAddress: wagmiAddress,
          isSmartAccountReady: true,
          isLoading: false,
          error: null,
          deploymentSupported,
        }));

        console.log('[DEBUG useWeb3AuthSmartAccount] Smart account ready:', {
          smartAccountAddress: wagmiAddress,
          deploymentSupported,
          hasAccountAbstractionProvider: !!web3Auth?.accountAbstractionProvider,
        });
      } else {
        console.log('[DEBUG useWeb3AuthSmartAccount] ❌ No address found from Wagmi');
        setState({
          smartAccountAddress: null,
          isSmartAccountReady: false,
          isLoading: false,
          error: new Error('Smart account address not available'),
          isDeployed: null,
          isDeploying: false,
          deploymentError: null,
          deploymentSupported,
        });
      }
    } catch (error) {
      console.error('[DEBUG useWeb3AuthSmartAccount] Error accessing smart account:', error);
      setState({
        smartAccountAddress: null,
        isSmartAccountReady: false,
        isLoading: false,
        error: error as Error,
        isDeployed: null,
        isDeploying: false,
        deploymentError: null,
        deploymentSupported,
      });
    }
  }, [
    web3Auth,
    isWeb3AuthConnected,
    isWagmiConnected,
    wagmiAddress,
    state.isLoading,
    deploymentSupported,
  ]);

  // Auto-refresh smart account when Web3Auth connects
  useEffect(() => {
    if (isWeb3AuthConnected && isWagmiConnected && !state.isSmartAccountReady && !state.isLoading) {
      console.log('🔄 Auto-refreshing Web3Auth smart account...');
      refreshSmartAccount();
    }
  }, [
    isWeb3AuthConnected,
    isWagmiConnected,
    state.isSmartAccountReady,
    state.isLoading,
    refreshSmartAccount,
  ]);

  // Auto-check deployment status when smart account becomes ready
  useEffect(() => {
    if (
      state.isSmartAccountReady &&
      state.smartAccountAddress &&
      state.isDeployed === null &&
      !state.isDeploying
    ) {
      console.log('🔄 Auto-checking deployment status via bytecode...');
      checkDeploymentStatus();
    }
  }, [
    state.isSmartAccountReady,
    state.smartAccountAddress,
    state.isDeployed,
    state.isDeploying,
    checkDeploymentStatus,
  ]);

  // Reset deployment state when disconnected
  useEffect(() => {
    if (!isWeb3AuthConnected || !isWagmiConnected) {
      setState((prev) => ({
        ...prev,
        smartAccountAddress: null,
        isSmartAccountReady: false,
        isLoading: false,
        error: null,
        isDeployed: null,
        isDeploying: false,
        deploymentError: null,
        deploymentSupported: false,
      }));
    }
  }, [isWeb3AuthConnected, isWagmiConnected]);

  // Update deployment support when network changes
  useEffect(() => {
    setState((prev) => ({ ...prev, deploymentSupported }));
  }, [deploymentSupported]);

  return {
    ...state,
    refreshSmartAccount,
    checkDeploymentStatus,
    deploySmartAccount,
  };
}
