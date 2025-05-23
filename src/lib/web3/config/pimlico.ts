import { http, type Chain } from 'viem';
import { createBundlerClient, createPaymasterClient } from 'viem/account-abstraction';
import { base, baseSepolia, sepolia, mainnet } from 'viem/chains';

/**
 * Pimlico configuration for different networks
 */
interface PimlicoNetworkConfig {
  bundlerUrl: string;
  paymasterUrl: string;
  chain: Chain;
  name: string;
}

/**
 * Get Pimlico API key from environment
 * Tries both client-side and server-side environment variables
 */
function getPimlicoApiKey(): string {
  // Try client-side first (available in browser)
  const apiKey =
    typeof window !== 'undefined'
      ? process.env.NEXT_PUBLIC_PIMLICO_API_KEY
      : process.env.PIMLICO_API_KEY || process.env.NEXT_PUBLIC_PIMLICO_API_KEY;

  if (!apiKey) {
    throw new Error(
      'PIMLICO_API_KEY environment variable is not set. Please set NEXT_PUBLIC_PIMLICO_API_KEY for client-side usage.'
    );
  }
  return apiKey;
}

/**
 * Get network configuration for a specific chain ID
 * This is lazy-loaded to avoid calling getPimlicoApiKey() at module initialization
 */
function getPimlicoNetworkConfig(chainId: number): PimlicoNetworkConfig {
  const apiKey = getPimlicoApiKey();

  const configs: Record<number, PimlicoNetworkConfig> = {
    // Ethereum Mainnet
    1: {
      bundlerUrl: `https://api.pimlico.io/v2/ethereum/rpc?apikey=${apiKey}`,
      paymasterUrl: `https://api.pimlico.io/v2/ethereum/rpc?apikey=${apiKey}`,
      chain: mainnet,
      name: 'Ethereum Mainnet',
    },
    // Ethereum Sepolia Testnet
    11155111: {
      bundlerUrl: `https://api.pimlico.io/v2/sepolia/rpc?apikey=${apiKey}`,
      paymasterUrl: `https://api.pimlico.io/v2/sepolia/rpc?apikey=${apiKey}`,
      chain: sepolia,
      name: 'Ethereum Sepolia',
    },
    // Base Mainnet
    8453: {
      bundlerUrl: `https://api.pimlico.io/v2/base/rpc?apikey=${apiKey}`,
      paymasterUrl: `https://api.pimlico.io/v2/base/rpc?apikey=${apiKey}`,
      chain: base,
      name: 'Base Mainnet',
    },
    // Base Sepolia Testnet
    84532: {
      bundlerUrl: `https://api.pimlico.io/v2/base-sepolia/rpc?apikey=${apiKey}`,
      paymasterUrl: `https://api.pimlico.io/v2/base-sepolia/rpc?apikey=${apiKey}`,
      chain: baseSepolia,
      name: 'Base Sepolia',
    },
  };

  return configs[chainId];
}

/**
 * Create a bundler client for the specified chain with paymaster integration
 * This enables automatic gas sponsorship through Pimlico's paymaster
 */
export function createBundlerClientForChain(chainId: number) {
  const config = getPimlicoNetworkConfig(chainId);
  if (!config) {
    throw new Error(`Bundler configuration not found for chain ID: ${chainId}`);
  }

  try {
    // Create paymaster client for sponsorship
    const paymasterClient = createPaymasterClient({
      transport: http(config.paymasterUrl),
    });

    // Create bundler client with paymaster integration
    return createBundlerClient({
      chain: config.chain,
      transport: http(config.bundlerUrl),
      paymaster: paymasterClient, // This enables automatic sponsorship
    });
  } catch (error) {
    console.error(`Failed to create bundler client for ${config.name}:`, error);
    throw new Error(`Failed to create bundler client for chain ${chainId}`);
  }
}

/**
 * Check if Pimlico is supported for the given chain
 */
export function isPimlicoSupported(chainId: number): boolean {
  const supportedChains = [1, 11155111, 8453, 84532]; // Ethereum, Sepolia, Base, Base Sepolia
  return supportedChains.includes(chainId);
}

/**
 * Get the network name for a given chain ID
 */
export function getPimlicoNetworkName(chainId: number): string {
  try {
    const config = getPimlicoNetworkConfig(chainId);
    return config?.name || `Unknown Network (${chainId})`;
  } catch {
    return `Unknown Network (${chainId})`;
  }
}

/**
 * Check if Pimlico is properly configured
 */
export function isPimlicoConfigured(): boolean {
  try {
    getPimlicoApiKey();
    return true;
  } catch {
    return false;
  }
}

/**
 * Create a paymaster client for gas sponsorship
 * This enables Pimlico to sponsor UserOperation gas fees
 */
export async function createPaymasterClientForChain(chainId: number) {
  const config = getPimlicoNetworkConfig(chainId);
  if (!config) {
    throw new Error(`Paymaster configuration not found for chain ID: ${chainId}`);
  }
  try {
    return createPaymasterClient({
      transport: http(config.paymasterUrl),
    });
  } catch (error) {
    console.error(`Failed to create paymaster client for ${config.name}:`, error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    throw new Error(`Failed to create paymaster client for chain ${chainId}: ${errorMessage}`);
  }
}

/**
 * Check if paymaster sponsorship is available for the chain
 */
export function isPaymasterSponsorshipAvailable(chainId: number): boolean {
  try {
    const config = getPimlicoNetworkConfig(chainId);
    return !!config && isPimlicoConfigured();
  } catch {
    return false;
  }
}
