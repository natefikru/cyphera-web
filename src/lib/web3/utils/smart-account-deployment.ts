import { type Address, type PublicClient, parseEther, formatEther } from 'viem';
import {
  createBundlerClientForChain,
  createPaymasterClientForChain,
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
    const bytecode = await publicClient.getBytecode({
      address: smartAccountAddress,
    });
    
    const isDeployed = bytecode !== undefined && bytecode !== '0x';
    console.log(`📋 Smart account ${smartAccountAddress} deployment status: ${isDeployed ? 'DEPLOYED' : 'NOT DEPLOYED'}`);
    return isDeployed;
  } catch (error) {
    console.error('Error checking smart account deployment:', error);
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
 * Deploy smart account by sending a minimal UserOperation with sponsored gas
 * This follows the backend pattern where the bundler automatically includes deployment
 * when sending a UserOperation to an undeployed smart account
 */
export async function deploySmartAccountWithUserOperation(
  smartAccountAddress: Address,
  chainId: number,
  web3AuthProvider: any
): Promise<string> {
  const networkConfig = getNetworkConfig(chainId);

  if (!networkConfig.pimlico.supported) {
    throw new Error(`Pimlico is not supported for chain ID: ${chainId}`);
  }

  if (!isPimlicoConfigured()) {
    throw new Error('Pimlico API key is not configured');
  }

  console.log('🚀 Deploying smart account using UserOperation pattern...');
  console.log(`📍 Smart account address: ${smartAccountAddress}`);
  console.log(`⛓️ Chain ID: ${chainId}`);
  console.log(`⛽ Using network gas config:`, networkConfig.gasConfig);

  try {
    // Create bundler client for the specific chain
    const bundlerClient = createBundlerClientForChain(chainId);
    
    // Use network config gas prices as fallback for sponsored transactions
    const gasPrices = {
      maxFeePerGas: networkConfig.gasConfig.maxFeePerGas,
      maxPriorityFeePerGas: networkConfig.gasConfig.maxPriorityFeePerGas,
    };
    console.log('💰 Using network gas config:', gasPrices);

    // Create a minimal UserOperation - a self-transfer of 0 ETH
    // This will trigger deployment if the smart account isn't deployed
    const calls = [{
      to: smartAccountAddress,    // Send to self
      value: BigInt(0),          // 0 ETH transfer
      data: '0x' as `0x${string}` // No calldata
    }];

    console.log('📤 Sending UserOperation (will include deployment if needed)...');
    
    // Use Web3Auth's sendUserOperation method
    // This should work with Web3Auth's account abstraction provider
    const userOpHash = await web3AuthProvider.request({
      method: 'eth_sendUserOperation',
      params: [{
        sender: smartAccountAddress,
        nonce: '0x0', // First operation
        initCode: '0x', // Let bundler handle init code
        callData: '0x', // Minimal call data for self-transfer
        callGasLimit: '0x5208', // 21000 gas for basic transfer
        verificationGasLimit: '0x1388', // 5000 gas for verification
        preVerificationGas: '0x5208', // 21000 gas for pre-verification
        maxFeePerGas: `0x${gasPrices.maxFeePerGas.toString(16)}`,
        maxPriorityFeePerGas: `0x${gasPrices.maxPriorityFeePerGas.toString(16)}`,
        paymasterAndData: '0x', // Let Pimlico handle paymaster
        signature: '0x' // Will be filled by Web3Auth
      }]
    });

    console.log(`✅ UserOperation sent: ${userOpHash}`);
    console.log('⏳ Waiting for UserOperation receipt...');

    // Wait for the UserOperation to be mined
    const receipt = await bundlerClient.waitForUserOperationReceipt({ 
      hash: userOpHash,
      timeout: 120_000 // 2 minutes timeout
    });

    if (!receipt.success) {
      throw new Error(`UserOperation failed. Receipt: ${JSON.stringify(receipt)}`);
    }

    const transactionHash = receipt.receipt.transactionHash;
    console.log(`🎉 Smart account deployment completed! Transaction: ${transactionHash}`);
    
    return transactionHash;
  } catch (error: any) {
    let errorMessage = `Error deploying smart account: ${error.message}`;
    
    if (error.code === 'NETWORK_ERROR') {
      errorMessage = 'Network error during deployment. Please check your connection and try again.';
    } else if (error.code === 'INSUFFICIENT_FUNDS') {
      errorMessage = 'Insufficient funds for deployment. Please contact support.';
    } else if (error.message?.includes('User rejected')) {
      errorMessage = 'Deployment cancelled by user';
    }

    console.error('❌ Smart account deployment failed:', error);
    throw new Error(errorMessage);
  }
}

/**
 * Legacy function name for backward compatibility
 * @deprecated Use deploySmartAccountWithUserOperation instead
 */
export async function deploySmartAccountWithSponsoredGas(
  smartAccount: any,
  chainId: number
): Promise<void> {
  throw new Error('This function should not be called directly. Use the UserOperation pattern through the API endpoint.');
}

/**
 * Estimate gas for smart account deployment
 */
export async function estimateDeploymentGas(
  smartAccountAddress: Address,
  chainId: number
): Promise<{
  gasLimit: bigint;
  maxFeePerGas: bigint;
  maxPriorityFeePerGas: bigint;
  estimatedCost: string;
}> {
  const networkConfig = getNetworkConfig(chainId);
  
  if (!isPimlicoSupported(chainId)) {
    throw new Error(`Gas estimation not supported for chain ID: ${chainId}`);
  }

  try {
    // Use network config gas prices for estimation
    const gasPrices = {
      maxFeePerGas: networkConfig.gasConfig.maxFeePerGas,
      maxPriorityFeePerGas: networkConfig.gasConfig.maxPriorityFeePerGas,
    };
    
    // Estimate gas for deployment UserOperation
    const gasLimit = BigInt(100000); // Conservative estimate for deployment
    const totalGas = gasLimit + BigInt(50000); // Add verification gas
    const estimatedCost = formatEther(totalGas * gasPrices.maxFeePerGas);

    return {
      gasLimit,
      maxFeePerGas: gasPrices.maxFeePerGas,
      maxPriorityFeePerGas: gasPrices.maxPriorityFeePerGas,
      estimatedCost: `${estimatedCost} ETH`,
    };
  } catch (error) {
    console.error('Error estimating deployment gas:', error);
    throw new Error('Failed to estimate deployment gas');
  }
}

/**
 * Deploy smart account using Web3Auth provider with standard transaction methods
 * This approach uses regular transactions instead of UserOperations
 */
export async function deploySmartAccountWithWeb3Auth(
  smartAccountAddress: Address,
  chainId: number,
  web3AuthProvider: any
): Promise<string> {
  const networkConfig = getNetworkConfig(chainId);
  
  console.log('🚀 Deploying smart account using Web3Auth transaction...');
  console.log(`📍 Smart account address: ${smartAccountAddress}`);
  console.log(`⛓️ Chain ID: ${chainId}`);
  
  try {
    // Get the current account (should be the smart account address)
    const accounts = await web3AuthProvider.request({
      method: 'eth_accounts',
    });
    
    if (!accounts || accounts.length === 0) {
      throw new Error('No accounts available from Web3Auth');
    }
    
    const currentAccount = accounts[0];
    console.log('🔑 Current account:', currentAccount);
    
    // Check if the account matches the smart account address
    if (currentAccount.toLowerCase() !== smartAccountAddress.toLowerCase()) {
      console.warn('⚠️ Account mismatch, but proceeding with deployment...');
    }
    
    // Send a minimal transaction to trigger deployment
    // This will be a self-transfer of 0 ETH which should trigger smart account deployment
    const transactionParams = {
      from: currentAccount,
      to: smartAccountAddress,
      value: '0x0', // 0 ETH
      data: '0x', // No data
      gas: '0x5208', // 21000 gas (standard transfer)
      gasPrice: `0x${networkConfig.gasConfig.maxFeePerGas.toString(16)}`,
    };
    
    console.log('📤 Sending deployment transaction:', transactionParams);
    
    const transactionHash = await web3AuthProvider.request({
      method: 'eth_sendTransaction',
      params: [transactionParams],
    });
    
    console.log('✅ Transaction sent:', transactionHash);
    
    // Wait for transaction confirmation
    let receipt = null;
    let attempts = 0;
    const maxAttempts = 60; // Wait up to 60 seconds
    
    while (!receipt && attempts < maxAttempts) {
      try {
        receipt = await web3AuthProvider.request({
          method: 'eth_getTransactionReceipt',
          params: [transactionHash],
        });
        
        if (receipt) {
          console.log('📥 Transaction confirmed:', receipt);
          break;
        }
      } catch (error) {
        // Transaction might still be pending
      }
      
      attempts++;
      await new Promise(resolve => setTimeout(resolve, 1000)); // Wait 1 second
    }
    
    if (!receipt) {
      throw new Error('Transaction confirmation timeout');
    }
    
    if (receipt.status === '0x0') {
      throw new Error('Transaction failed');
    }
    
    console.log('🎉 Smart account deployed successfully with Web3Auth transaction!');
    return transactionHash;
    
  } catch (error: any) {
    console.error('❌ Web3Auth deployment failed:', error);
    
    let errorMessage = 'Smart account deployment failed';
    
    if (error.message?.includes('User rejected')) {
      errorMessage = 'Deployment cancelled by user';
    } else if (error.message?.includes('insufficient funds')) {
      errorMessage = 'Insufficient funds for deployment transaction';
    } else if (error.message?.includes('timeout')) {
      errorMessage = 'Deployment transaction timed out';
    } else if (error.message) {
      errorMessage = `Deployment failed: ${error.message}`;
    }
    
    throw new Error(errorMessage);
  }
}
