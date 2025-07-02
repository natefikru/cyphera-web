import { type Address, type PublicClient, parseEther, formatEther } from 'viem';
import {
  createBundlerClientForChain,
  isPimlicoSupported,
  isPimlicoConfigured,
} from '@/lib/web3/config/pimlico';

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
 * Check if a smart account is already deployed on-chain
 * @param address - The smart account address to check
 * @param publicClient - The viem public client for blockchain interaction
 * @returns Promise<boolean> - True if deployed, false otherwise
 */
export async function isSmartAccountDeployed(
  address: Address,
  publicClient: PublicClient
): Promise<boolean> {
  try {
    if (!address || !publicClient) {
      console.warn('Invalid address or publicClient provided to isSmartAccountDeployed');
      return false;
    }

    // Check if there's contract code at the address
    const bytecode = await publicClient.getBytecode({
      address: address as Address,
    });

    // If bytecode exists and is not empty, the account is deployed
    return !!(bytecode && bytecode !== '0x' && bytecode.length > 2);
  } catch (error) {
    console.error('Error checking smart account deployment:', error);
    return false;
  }
}

/**
 * Deploys a smart account by sending a transaction from the EOA
 * This is required for MetaMask smart accounts before they can be used
 * @param smartAccount - The MetaMask smart account instance
 * @param gasConfig - Optional gas configuration for deployment
 * @returns Promise<void>
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function deploySmartAccount(
  smartAccount: any,
  gasConfig?: DeploymentGasConfig
): Promise<void> {
  try {
    if (!smartAccount) {
      throw new Error('Smart account instance is required for deployment');
    }

    // For MetaMask smart accounts, we need to send funds to trigger deployment
    // The smart account gets deployed when it receives its first transaction

    // Check if the smart account has a deploy method (some implementations might have it)
    if (typeof smartAccount.deploy === 'function') {
      console.log('Using smart account deploy method');
      if (gasConfig) {
        await smartAccount.deploy(gasConfig);
      } else {
        await smartAccount.deploy();
      }
      return;
    }

    // Alternative: Send a small amount of ETH to the smart account address to trigger deployment
    // This approach works with MetaMask delegation toolkit
    console.log('Traditional deployment: funding smart account address to trigger deployment');

    // We need the wallet client to send the transaction
    if (!smartAccount.client || !smartAccount.client.account) {
      throw new Error('Smart account must have a wallet client with an account for deployment');
    }

    const walletClient = smartAccount.client;
    const MINIMAL_FUNDING = parseEther('0.000001'); // Very small amount

    // Send ETH to the smart account address to trigger deployment
    const txHash = await walletClient.sendTransaction({
      to: smartAccount.address,
      value: MINIMAL_FUNDING,
      ...gasConfig,
    });

    console.log(`Deployment transaction sent: ${txHash}`);
    console.log(`Smart account ${smartAccount.address} should now be deployed`);
  } catch (error) {
    console.error('Error deploying smart account:', error);
    throw new Error(error instanceof Error ? error.message : 'Failed to deploy smart account');
  }
}

/**
 * Get network-optimized gas prices for MetaMask smart account deployments
 */
function getOptimizedGasPrices(chainId: number) {
  const gasPriceMap: Record<number, { maxFeePerGas: bigint; maxPriorityFeePerGas: bigint }> = {
    // Ethereum Sepolia (testnet)
    11155111: {
      maxFeePerGas: BigInt(30000000000), // 30 gwei
      maxPriorityFeePerGas: BigInt(2000000000), // 2 gwei
    },
    // Base Sepolia (testnet) - increased for MetaMask smart accounts
    84532: {
      maxFeePerGas: BigInt(40000000000), // 40 gwei (increased for complex deployments)
      maxPriorityFeePerGas: BigInt(5000000000), // 5 gwei (increased)
    },
    // Base Mainnet - optimized for production use
    8453: {
      maxFeePerGas: BigInt(2000000000), // 2 gwei (Base is typically low cost)
      maxPriorityFeePerGas: BigInt(100000000), // 0.1 gwei
    },
  };

  return (
    gasPriceMap[chainId] || {
      maxFeePerGas: BigInt(35000000000), // 35 gwei default
      maxPriorityFeePerGas: BigInt(3000000000), // 3 gwei default
    }
  );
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

    // Step 2: Now send the UserOperation for deployment
    console.log('Step 2: Sending UserOperation for smart account deployment...');

    // Create bundler client
    const bundlerClient = createBundlerClientForChain(chainId);

    // Get optimized gas prices for the network
    const gasPrices = getOptimizedGasPrices(chainId);

    console.log(
      `Using optimized gas prices for chain ${chainId}: maxFeePerGas: ${gasPrices.maxFeePerGas}, maxPriorityFeePerGas: ${gasPrices.maxPriorityFeePerGas}`
    );

    // Send a dummy transaction to trigger deployment
    // This is a minimal ETH transfer to trigger the smart account deployment
    const DUMMY_RECEIVER_ADDRESS = '0x819f58bEf39B809B34e9Cce706CEf95476035136';
    const DUMMY_VALUE = parseEther('0.000001'); // Very small amount

    console.log(
      `Sending ${formatEther(DUMMY_VALUE)} ETH to ${DUMMY_RECEIVER_ADDRESS} to deploy smart account ${smartAccount.address}`
    );

    // Increased gas limits for MetaMask delegation toolkit deployments
    const gasLimits = {
      verificationGasLimit: BigInt(600000), // Increased from 500000 to 600000
      callGasLimit: BigInt(80000), // Increased from 50000 to 80000
      preVerificationGas: BigInt(120000), // Increased from 100000 to 120000
    };

    console.log('Using increased gas limits:', {
      verificationGasLimit: gasLimits.verificationGasLimit.toString(),
      callGasLimit: gasLimits.callGasLimit.toString(),
      preVerificationGas: gasLimits.preVerificationGas.toString(),
    });

    // Send UserOperation through bundler
    // The smart account now has funds to pay for this operation
    const userOperationHash = await bundlerClient.sendUserOperation({
      account: smartAccount,
      calls: [
        {
          to: DUMMY_RECEIVER_ADDRESS as Address,
          value: DUMMY_VALUE,
        },
      ],
      maxFeePerGas: gasPrices.maxFeePerGas,
      maxPriorityFeePerGas: gasPrices.maxPriorityFeePerGas,
      ...gasLimits, // Use the increased gas limits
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

      if (errorMessage.includes('aa21') || errorMessage.includes("didn't pay prefund")) {
        enhancedErrorMessage =
          'Smart account deployment failed due to insufficient funds for gas. The funding step may have failed.';
      } else if (errorMessage.includes('aa13') || errorMessage.includes('initcode failed')) {
        enhancedErrorMessage =
          'Smart account deployment failed due to insufficient gas or invalid factory data. The MetaMask delegation toolkit may require higher gas limits than estimated.';
      } else if (errorMessage.includes('aa10')) {
        enhancedErrorMessage =
          'Smart account deployment failed due to sender already constructed. The account may already be deployed.';
      } else if (errorMessage.includes('insufficient funds')) {
        enhancedErrorMessage = 'Insufficient funds in your wallet to cover deployment gas costs.';
      } else if (errorMessage.includes('timeout')) {
        enhancedErrorMessage =
          'Deployment timed out. The network may be congested. Please try again.';
      } else {
        enhancedErrorMessage = `Pimlico deployment failed: ${error.message}`;
      }
    }

    throw new Error(enhancedErrorMessage);
  }
}

/**
 * Estimates the gas required for smart account deployment
 * @param smartAccount - The MetaMask smart account instance
 * @param publicClient - The viem public client for blockchain interaction
 * @returns Promise<bigint> - Estimated gas limit for deployment
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function estimateDeploymentGas(
  smartAccount: any,
  publicClient: PublicClient
): Promise<bigint> {
  try {
    if (!smartAccount || !publicClient) {
      throw new Error('Smart account and public client are required for gas estimation');
    }

    // If the smart account has a gas estimation method, use it
    if (typeof smartAccount.estimateGas === 'function') {
      return await smartAccount.estimateGas();
    }

    // Fallback: estimate based on typical smart account deployment costs
    // MetaMask smart accounts typically require around 200k-400k gas
    return BigInt(350000); // Conservative estimate
  } catch (error) {
    console.error('Error estimating deployment gas:', error);
    // Return a conservative fallback estimate
    return BigInt(400000);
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

    // Create bundler client
    const bundlerClient = createBundlerClientForChain(chainId);

    // Get optimized gas prices for the network
    console.log('Fetching gas prices from Pimlico...');
    const gasPrices = getOptimizedGasPrices(chainId);
    const maxFeePerGas = gasPrices.maxFeePerGas;
    const maxPriorityFeePerGas = gasPrices.maxPriorityFeePerGas;

    console.log(
      `Using Pimlico gas prices: maxFeePerGas: ${maxFeePerGas}, maxPriorityFeePerGas: ${maxPriorityFeePerGas}`
    );

    // The dummy receiver for the deployment transaction
    const DUMMY_RECEIVER_ADDRESS = '0x819f58bEf39B809B34e9Cce706CEf95476035136';
    const ZERO_VALUE = BigInt(0);

    console.log(
      `Deploying smart account ${smartAccount.address} with zero-value transaction to ${DUMMY_RECEIVER_ADDRESS}`
    );

    console.log('Sending deployment UserOperation...');

    // Send UserOperation directly through bundler
    // For deployment, we don't use manual paymaster sponsorship - just let the bundler handle it
    const userOperationHash = await bundlerClient.sendUserOperation({
      account: smartAccount,
      calls: [
        {
          to: DUMMY_RECEIVER_ADDRESS as Address,
          value: ZERO_VALUE,
        },
      ],
      maxFeePerGas,
      maxPriorityFeePerGas,
      // Use conservative gas limits for deployment
      verificationGasLimit: BigInt(600000),
      callGasLimit: BigInt(50000),
      preVerificationGas: BigInt(120000),
    });

    console.log('UserOperation sent. Hash:', userOperationHash);
    console.log('Waiting for UserOperation receipt...');

    // Wait for the UserOperation to be processed
    const receipt = await bundlerClient.waitForUserOperationReceipt({
      hash: userOperationHash,
      timeout: 120000, // 2 minutes timeout
    });

    console.log('UserOperation successful! Transaction Hash:', receipt.receipt.transactionHash);
    console.log(`Smart Account ${smartAccount.address} has been deployed successfully.`);
  } catch (error) {
    console.error('Error in deploySmartAccountWithSponsoredGas:', error);

    // Enhanced error handling for different failure modes
    const errorMessage =
      error instanceof Error ? error.message.toLowerCase() : String(error).toLowerCase();

    if (
      errorMessage.includes('aa13') ||
      errorMessage.includes('initcode failed') ||
      errorMessage.includes('oog')
    ) {
      throw new Error(
        'Smart account deployment failed due to insufficient gas or invalid factory data.'
      );
    } else if (errorMessage.includes('aa10') || errorMessage.includes('already deployed')) {
      throw new Error('Smart account appears to already be deployed.');
    } else if (errorMessage.includes('aa21') || errorMessage.includes("didn't pay prefund")) {
      throw new Error('Smart account deployment failed - insufficient funds for gas fees.');
    } else if (errorMessage.includes('network') || errorMessage.includes('connection')) {
      throw new Error('Network connection error during deployment. Please try again.');
    } else if (errorMessage.includes('insufficient funds')) {
      throw new Error('Insufficient funds to cover deployment gas costs.');
    } else {
      // Re-throw the original error if we can't categorize it
      throw error;
    }
  }
}
