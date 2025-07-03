import { type Address, type PublicClient, parseEther, formatEther } from 'viem';
import {
  createBundlerClientForChain,
  isPimlicoSupported,
  isPimlicoConfigured,
} from '@/lib/web3/config/pimlico';
import { getNetworkConfig } from '@/lib/web3/config/networks';

/**
 * Gas configuration options for smart account deployment
 */
interface DeploymentGasConfig {
  gasLimit?: bigint;
  gasPrice?: bigint;
  maxFeePerGas?: bigint;
  maxPriorityFeePerGas?: bigint;
}

/**
 * Check if a smart account is deployed on the specified chain
 * @param smartAccountAddress - The smart account address to check
 * @param publicClient - The public client for the chain
 * @returns Promise<boolean> - True if deployed, false otherwise
 */
export async function isSmartAccountDeployed(
  smartAccountAddress: Address,
  publicClient: PublicClient
): Promise<boolean> {
  try {
    const bytecode = await publicClient.getBytecode({ address: smartAccountAddress });
    return bytecode !== undefined && bytecode !== '0x';
  } catch (error) {
    console.warn(`Failed to check smart account deployment status: ${error}`);
    return false;
  }
}

/**
 * Get network-optimized gas prices for smart account deployments
 * Now uses centralized network configuration
 */
function getOptimizedGasPrices(chainId: number) {
  const networkConfig = getNetworkConfig(chainId);
  return networkConfig.gasConfig;
}

/**
 * Estimate gas for smart account deployment
 */
export async function estimateSmartAccountDeploymentGas(
  smartAccountAddress: Address,
  publicClient: PublicClient,
  chainId: number
): Promise<DeploymentGasConfig> {
  try {
    // Get optimized gas prices from centralized config
    const gasPrices = getOptimizedGasPrices(chainId);
    
    // Estimate gas for a simple deployment transaction
    const gasLimit = await publicClient.estimateGas({
      to: smartAccountAddress,
      value: BigInt(0),
      data: '0x',
    });

    // Add 20% buffer for gas limit
    const bufferedGasLimit = (gasLimit * BigInt(120)) / BigInt(100);

    return {
      gasLimit: bufferedGasLimit,
      maxFeePerGas: gasPrices.maxFeePerGas,
      maxPriorityFeePerGas: gasPrices.maxPriorityFeePerGas,
    };
  } catch (error) {
    console.warn('Failed to estimate deployment gas, using defaults:', error);
    
    // Fallback to default values from centralized config
    const gasPrices = getOptimizedGasPrices(chainId);
    return {
      gasLimit: BigInt(100000), // Default deployment gas limit
      maxFeePerGas: gasPrices.maxFeePerGas,
      maxPriorityFeePerGas: gasPrices.maxPriorityFeePerGas,
    };
  }
}

/**
 * Deploy a smart account using standard transaction (requires gas fees)
 */
export async function deploySmartAccountWithGas(
  smartAccount: any,
  chainId: number,
  publicClient: PublicClient
): Promise<void> {
  try {
    console.log(`Deploying smart account ${smartAccount.address} on chain ${chainId}...`);

    // Check if already deployed
    const isDeployed = await isSmartAccountDeployed(smartAccount.address, publicClient);
    if (isDeployed) {
      console.log('Smart account is already deployed');
      return;
    }

    // Get gas configuration from centralized config
    const gasConfig = getOptimizedGasPrices(chainId);

    // Get the wallet client from the smart account
    const walletClient = smartAccount.client;
    if (!walletClient) {
      throw new Error('Smart account must have a wallet client for deployment');
    }

    // Send deployment transaction
    const deploymentHash = await walletClient.sendTransaction({
      to: smartAccount.address,
      value: BigInt(0),
      data: '0x',
      maxFeePerGas: gasConfig.maxFeePerGas,
      maxPriorityFeePerGas: gasConfig.maxPriorityFeePerGas,
    });

    console.log(`Deployment transaction sent: ${deploymentHash}`);

    // Wait for confirmation
    const receipt = await publicClient.waitForTransactionReceipt({
      hash: deploymentHash,
      timeout: 120000, // 2 minutes
    });

    if (receipt.status === 'success') {
      console.log(`Smart account deployed successfully: ${receipt.transactionHash}`);
    } else {
      throw new Error('Deployment transaction failed');
    }
  } catch (error) {
    console.error('Error deploying smart account:', error);
    throw error;
  }
}

/**
 * Deploys a smart account using Pimlico bundler and paymaster
 * This method uses UserOperations instead of direct deployment transactions
 * @param smartAccount - The MetaMask smart account instance
 * @param chainId - The chain ID for the deployment
 * @returns Promise<void>
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function deploySmartAccountWithPimlico(
  smartAccount: any,
  chainId: number
): Promise<void> {
  try {
    if (!smartAccount) {
      throw new Error('Smart account instance is required for Pimlico deployment');
    }

    if (!isPimlicoSupported(chainId)) {
      throw new Error(`Pimlico is not supported on chain ${chainId}`);
    }

    if (!isPimlicoConfigured()) {
      throw new Error('Pimlico API key is not configured');
    }

    // Check if already deployed
    const isDeployed = await smartAccount.isDeployed();
    if (isDeployed) {
      console.log('Smart account is already deployed');
      return;
    }

    console.log('Deploying smart account using Pimlico bundler...');

    // Get the wallet client from the smart account
    if (!smartAccount.client || !smartAccount.client.account) {
      throw new Error('Smart account must have a wallet client for Pimlico deployment');
    }

    const walletClient = smartAccount.client;

    // Step 1: Fund the smart account address so it can pay for its own UserOperation
    const fundingAmount = parseEther('0.01'); // 0.01 ETH should be enough for deployment gas

    console.log(
      `Step 1: Funding smart account ${smartAccount.address} with ${formatEther(fundingAmount)} ETH for gas...`
    );

    const fundingTxHash = await walletClient.sendTransaction({
      to: smartAccount.address,
      value: fundingAmount,
    });

    console.log(`Funding transaction sent: ${fundingTxHash}`);
    console.log('Waiting for funding transaction to be confirmed...');

    // Wait a bit for the funding transaction to be mined
    await new Promise((resolve) => setTimeout(resolve, 5000));

    // Step 2: Send a UserOperation to deploy the smart account
    console.log('Step 2: Sending UserOperation to deploy smart account...');

    // Create bundler client using centralized config
    const bundlerClient = createBundlerClientForChain(chainId);

    // Get optimized gas prices from centralized config
    const gasPrices = getOptimizedGasPrices(chainId);
    const maxFeePerGas = gasPrices.maxFeePerGas;
    const maxPriorityFeePerGas = gasPrices.maxPriorityFeePerGas;

    console.log(
      `Using network gas prices: maxFeePerGas: ${maxFeePerGas}, maxPriorityFeePerGas: ${maxPriorityFeePerGas}`
    );

    // The dummy receiver for the deployment transaction
    const DUMMY_RECEIVER_ADDRESS = '0x819f58bEf39B809B34e9Cce706CEf95476035136';
    const ZERO_VALUE = BigInt(0);

    console.log(
      `Deploying smart account ${smartAccount.address} with zero-value transaction to ${DUMMY_RECEIVER_ADDRESS}`
    );

    // Send UserOperation for deployment
    const userOperationHash = await bundlerClient.sendUserOperation({
      account: smartAccount,
      calls: [
        {
          to: DUMMY_RECEIVER_ADDRESS,
          value: ZERO_VALUE,
          data: '0x',
        },
      ],
      maxFeePerGas,
      maxPriorityFeePerGas,
    });

    console.log('UserOperation sent. Hash:', userOperationHash);
    console.log('Waiting for UserOperation receipt...');

    // Wait for the UserOperation to be processed
    const receipt = await bundlerClient.waitForUserOperationReceipt({
      hash: userOperationHash,
      timeout: 120000, // Increased timeout to 120 seconds
    });

    console.log('UserOperation successful! Transaction Hash:', receipt.receipt.transactionHash);
    console.log(`Smart Account ${smartAccount.address} has been deployed using Pimlico.`);
  } catch (error) {
    console.error('Error deploying smart account with Pimlico:', error);

    // Enhanced error handling for specific AA errors
    let enhancedErrorMessage = 'Failed to deploy smart account with Pimlico';

    if (error instanceof Error) {
      const errorMessage = error.message.toLowerCase();

      if (errorMessage.includes('insufficient funds')) {
        enhancedErrorMessage = 'Insufficient funds for smart account deployment. Please ensure the account has enough ETH for gas fees.';
      } else if (errorMessage.includes('user operation reverted')) {
        enhancedErrorMessage = 'Smart account deployment transaction reverted. This may be due to network congestion or invalid parameters.';
      } else if (errorMessage.includes('timeout')) {
        enhancedErrorMessage = 'Smart account deployment timed out. The transaction may still be pending on the network.';
      } else if (errorMessage.includes('bundler')) {
        enhancedErrorMessage = 'Pimlico bundler error during deployment. Please check your API key and try again.';
      } else if (errorMessage.includes('paymaster')) {
        enhancedErrorMessage = 'Paymaster error during deployment. Gas sponsorship may be unavailable.';
      } else if (errorMessage.includes('already deployed')) {
        enhancedErrorMessage = 'Smart account is already deployed.';
      } else {
        enhancedErrorMessage = `Smart account deployment failed: ${error.message}`;
      }
    }

    throw new Error(enhancedErrorMessage);
  }
}

/**
 * Deploys a smart account using Pimlico bundler WITH paymaster gas sponsorship
 * This method sponsors the gas fees so users don't pay anything
 * @param smartAccount - The MetaMask smart account instance
 * @param chainId - The chain ID for the deployment
 * @returns Promise<void>
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function deploySmartAccountWithSponsoredGas(
  smartAccount: any,
  chainId: number
): Promise<void> {
  try {
    if (!smartAccount) {
      throw new Error('Smart account instance is required for sponsored deployment');
    }

    if (!isPimlicoSupported(chainId)) {
      throw new Error(`Pimlico is not supported on chain ${chainId}`);
    }

    if (!isPimlicoConfigured()) {
      throw new Error('Pimlico API key is not configured');
    }

    console.log('Deploying smart account using Pimlico bundler with gas sponsorship...');

    // Create bundler client using centralized config
    const bundlerClient = createBundlerClientForChain(chainId);

    // Get optimized gas prices from centralized config
    const gasPrices = getOptimizedGasPrices(chainId);
    const maxFeePerGas = gasPrices.maxFeePerGas;
    const maxPriorityFeePerGas = gasPrices.maxPriorityFeePerGas;

    console.log(
      `Using network gas prices: maxFeePerGas: ${maxFeePerGas}, maxPriorityFeePerGas: ${maxPriorityFeePerGas}`
    );

    // The dummy receiver for the deployment transaction
    const DUMMY_RECEIVER_ADDRESS = '0x819f58bEf39B809B34e9Cce706CEf95476035136';
    const ZERO_VALUE = BigInt(0);

    console.log(
      `Deploying smart account ${smartAccount.address} with zero-value transaction to ${DUMMY_RECEIVER_ADDRESS}`
    );

    console.log('Sending deployment UserOperation...');

    // Send UserOperation for deployment with paymaster sponsorship
    const userOperationHash = await bundlerClient.sendUserOperation({
      account: smartAccount,
      calls: [
        {
          to: DUMMY_RECEIVER_ADDRESS,
          value: ZERO_VALUE,
          data: '0x',
        },
      ],
      maxFeePerGas,
      maxPriorityFeePerGas,
      // Note: Paymaster configuration would be handled by the bundler client
      // when properly configured with paymaster endpoints
    });

    console.log('UserOperation sent. Hash:', userOperationHash);
    console.log('Waiting for UserOperation receipt...');

    // Wait for the UserOperation to be processed
    const receipt = await bundlerClient.waitForUserOperationReceipt({
      hash: userOperationHash,
      timeout: 120000, // 2 minutes timeout
    });

    console.log('UserOperation successful! Transaction Hash:', receipt.receipt.transactionHash);
    console.log(`Smart Account ${smartAccount.address} has been deployed with sponsored gas.`);
  } catch (error) {
    console.error('Error deploying smart account with sponsored gas:', error);

    // Enhanced error handling
    let enhancedErrorMessage = 'Failed to deploy smart account with sponsored gas';

    if (error instanceof Error) {
      const errorMessage = error.message.toLowerCase();

      if (errorMessage.includes('paymaster')) {
        enhancedErrorMessage = 'Paymaster sponsorship failed. Gas sponsorship may be unavailable for this network.';
      } else if (errorMessage.includes('user operation reverted')) {
        enhancedErrorMessage = 'Sponsored deployment transaction reverted. This may be due to network conditions.';
      } else if (errorMessage.includes('timeout')) {
        enhancedErrorMessage = 'Sponsored deployment timed out. The transaction may still be pending.';
      } else if (errorMessage.includes('bundler')) {
        enhancedErrorMessage = 'Pimlico bundler error during sponsored deployment. Please check configuration.';
      } else {
        enhancedErrorMessage = `Sponsored deployment failed: ${error.message}`;
      }
    }

    throw new Error(enhancedErrorMessage);
  }
}
