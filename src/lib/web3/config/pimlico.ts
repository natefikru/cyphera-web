import { http, type Chain } from 'viem';
import { createBundlerClient, createPaymasterClient } from 'viem/account-abstraction';
import { baseSepolia, sepolia, base } from 'viem/chains';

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
      'PIMLICO_API_KEY environment variable is not set. Please set PIMLICO_API_KEY for server-side or NEXT_PUBLIC_PIMLICO_API_KEY for client-side usage.'
    );
  }
  return apiKey;
}

/**
 * Get network configuration for a specific chain ID
 * This is lazy-loaded to avoid calling getPimlicoApiKey() at module initialization
 * Supports both testnet and mainnet networks
 */
export function getPimlicoConfig(chainId: number) {
  const apiKey = getPimlicoApiKey();
  
  const networkConfigs: Record<number, { bundlerUrl: string; paymasterUrl: string; chain: Chain }> = {
    // Ethereum Sepolia (testnet)
    11155111: {
      bundlerUrl: `https://api.pimlico.io/v2/11155111/rpc?apikey=${apiKey}`,
      paymasterUrl: `https://api.pimlico.io/v2/11155111/rpc?apikey=${apiKey}`,
      chain: sepolia,
    },
    // Base Sepolia (testnet)
    84532: {
      bundlerUrl: `https://api.pimlico.io/v2/84532/rpc?apikey=${apiKey}`,
      paymasterUrl: `https://api.pimlico.io/v2/84532/rpc?apikey=${apiKey}`,
      chain: baseSepolia,
    },
    // Base Mainnet
    8453: {
      bundlerUrl: `https://api.pimlico.io/v2/8453/rpc?apikey=${apiKey}`,
      paymasterUrl: `https://api.pimlico.io/v2/8453/rpc?apikey=${apiKey}`,
      chain: base,
    },
  };

  const config = networkConfigs[chainId];
  if (!config) {
    throw new Error(`Pimlico configuration not found for chain ID: ${chainId}`);
  }

  return config;
}

/**
 * Create a bundler client for the specified chain
 */
export function createBundlerClientForChain(chainId: number) {
  const config = getPimlicoConfig(chainId);
  if (!config) {
    throw new Error(`Bundler configuration not found for chain ID: ${chainId}`);
  }

  return createBundlerClient({
    transport: http(config.bundlerUrl),
    chain: config.chain,
  });
}

/**
 * Check if Pimlico is supported for the given chain
 * Now supports testnets and Base Mainnet
 */
export function isPimlicoSupported(chainId: number): boolean {
  const supportedChains = [11155111, 84532, 8453]; // Sepolia, Base Sepolia, Base Mainnet
  return supportedChains.includes(chainId);
}

/**
 * Get human-readable network name for Pimlico supported chains
 */
export function getPimlicoNetworkName(chainId: number): string {
  try {
    const config = getPimlicoConfig(chainId);
    return config?.chain.name || `Unknown Network (${chainId})`;
  } catch {
    return `Unsupported Network (${chainId})`;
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
 * Create a paymaster client for the specified chain
 */
export async function createPaymasterClientForChain(chainId: number) {
  const config = getPimlicoConfig(chainId);
  if (!config) {
    throw new Error(`Paymaster configuration not found for chain ID: ${chainId}`);
  }

  return createPaymasterClient({
    transport: http(config.paymasterUrl),
  });
}

/**
 * Check if paymaster sponsorship is available for the given chain
 */
export function isPaymasterSponsorshipAvailable(chainId: number): boolean {
  try {
    const config = getPimlicoConfig(chainId);
    return !!config && isPimlicoConfigured();
  } catch {
    return false;
  }
}
