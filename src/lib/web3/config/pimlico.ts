import { http, type Chain } from 'viem';
import { createBundlerClient, createPaymasterClient } from 'viem/account-abstraction';
import { 
  getNetworkConfig, 
  isPimlicoSupportedForChain, 
  getPimlicoSupportedChainIds 
} from '@/lib/web3/config/networks';

/**
 * Get Pimlico configuration for a specific chain ID
 * Now uses centralized network configuration
 */
export function getPimlicoConfig(chainId: number) {
  const networkConfig = getNetworkConfig(chainId);
  
  if (!networkConfig.pimlico.supported) {
    throw new Error(`Pimlico is not supported for chain ID: ${chainId}`);
  }
  
  if (!networkConfig.pimlico.bundlerUrl || !networkConfig.pimlico.paymasterUrl) {
    throw new Error(`Pimlico configuration incomplete for chain ID: ${chainId} (missing API key)`);
  }
  
  return {
    bundlerUrl: networkConfig.pimlico.bundlerUrl,
    paymasterUrl: networkConfig.pimlico.paymasterUrl,
    chain: networkConfig.chain,
  };
}

/**
 * Create a bundler client for the specified chain
 */
export function createBundlerClientForChain(chainId: number) {
  const config = getPimlicoConfig(chainId);
  
  return createBundlerClient({
    transport: http(config.bundlerUrl),
    chain: config.chain,
  });
}

/**
 * Check if Pimlico is supported for the given chain
 */
export function isPimlicoSupported(chainId: number): boolean {
  return isPimlicoSupportedForChain(chainId);
}

/**
 * Get all Pimlico supported chain IDs
 */
export function getPimlicoSupportedChains(): number[] {
  return getPimlicoSupportedChainIds();
}

/**
 * Get human-readable network name for Pimlico supported chains
 */
export function getPimlicoNetworkName(chainId: number): string {
  try {
    const networkConfig = getNetworkConfig(chainId);
    return networkConfig.name;
  } catch {
    return `Unsupported Network (${chainId})`;
  }
}

/**
 * Check if Pimlico is properly configured
 */
export function isPimlicoConfigured(): boolean {
  try {
    // Try to get config for Base Sepolia (common testnet)
    const testConfig = getPimlicoConfig(84532);
    return !!(testConfig.bundlerUrl && testConfig.paymasterUrl);
  } catch {
    return false;
  }
}

/**
 * Create a paymaster client for the specified chain
 */
export async function createPaymasterClientForChain(chainId: number) {
  const config = getPimlicoConfig(chainId);
  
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
    return !!(config.bundlerUrl && config.paymasterUrl);
  } catch {
    return false;
  }
}
