import { type Chain } from 'viem';
import { mainnet, sepolia, base, baseSepolia } from 'viem/chains';

/**
 * Centralized network configuration
 * Single source of truth for all network-specific settings
 */
export interface NetworkConfig {
  // Chain information
  chain: Chain;
  chainId: number;
  name: string;
  isTestnet: boolean;
  
  // RPC configuration
  rpcUrl: string;
  requiresApiKey: boolean;
  
  // Pimlico configuration
  pimlico: {
    supported: boolean;
    bundlerUrl: string;
    paymasterUrl: string;
  };
  
  // Gas configuration for smart account deployments
  gasConfig: {
    maxFeePerGas: bigint;
    maxPriorityFeePerGas: bigint;
  };
  
  // Circle integration
  circleNetworkType: string;
  
  // Explorer
  explorerUrl: string;
}

/**
 * Get environment-specific API keys
 */
function getApiKeys() {
  const infuraKey = process.env.NEXT_PUBLIC_INFURA_API_KEY;
  const pimlicoKey = process.env.NEXT_PUBLIC_PIMLICO_API_KEY || process.env.PIMLICO_API_KEY;
  
  return { infuraKey, pimlicoKey };
}

/**
 * Build RPC URL with API key injection
 */
function buildRpcUrl(baseUrl: string, apiKey?: string): string {
  if (!apiKey) {
    throw new Error('API key required for RPC URL');
  }
  return baseUrl.replace('{{API_KEY}}', apiKey);
}

/**
 * Build Pimlico URLs
 */
function buildPimlicoUrls(chainId: number, apiKey?: string) {
  if (!apiKey) {
    return {
      bundlerUrl: '',
      paymasterUrl: '',
    };
  }
  
  const baseUrl = `https://api.pimlico.io/v2/${chainId}/rpc?apikey=${apiKey}`;
  return {
    bundlerUrl: baseUrl,
    paymasterUrl: baseUrl,
  };
}

/**
 * Centralized network configurations
 */
export function getNetworkConfigs(): Record<number, NetworkConfig> {
  const { infuraKey, pimlicoKey } = getApiKeys();
  
  return {
    // Ethereum Mainnet
    1: {
      chain: mainnet,
      chainId: 1,
      name: 'Ethereum Mainnet',
      isTestnet: false,
      rpcUrl: buildRpcUrl('https://mainnet.infura.io/v3/{{API_KEY}}', infuraKey),
      requiresApiKey: true,
      pimlico: {
        supported: true,
        ...buildPimlicoUrls(1, pimlicoKey),
      },
      gasConfig: {
        maxFeePerGas: BigInt(30000000000), // 30 gwei
        maxPriorityFeePerGas: BigInt(2000000000), // 2 gwei
      },
      circleNetworkType: 'ETH',
      explorerUrl: 'https://etherscan.io',
    },
    
    // Ethereum Sepolia (testnet)
    11155111: {
      chain: sepolia,
      chainId: 11155111,
      name: 'Ethereum Sepolia',
      isTestnet: true,
      rpcUrl: buildRpcUrl('https://sepolia.infura.io/v3/{{API_KEY}}', infuraKey),
      requiresApiKey: true,
      pimlico: {
        supported: true,
        ...buildPimlicoUrls(11155111, pimlicoKey),
      },
      gasConfig: {
        maxFeePerGas: BigInt(30000000000), // 30 gwei
        maxPriorityFeePerGas: BigInt(2000000000), // 2 gwei
      },
      circleNetworkType: 'ETH-SEPOLIA',
      explorerUrl: 'https://sepolia.etherscan.io',
    },
    
    // Base Mainnet
    8453: {
      chain: base,
      chainId: 8453,
      name: 'Base Mainnet',
      isTestnet: false,
      rpcUrl: 'https://mainnet.base.org', // No API key needed
      requiresApiKey: false,
      pimlico: {
        supported: true,
        ...buildPimlicoUrls(8453, pimlicoKey),
      },
      gasConfig: {
        maxFeePerGas: BigInt(2000000000), // 2 gwei (Base is low cost)
        maxPriorityFeePerGas: BigInt(100000000), // 0.1 gwei
      },
      circleNetworkType: 'BASE',
      explorerUrl: 'https://basescan.org',
    },
    
    // Base Sepolia (testnet)
    84532: {
      chain: baseSepolia,
      chainId: 84532,
      name: 'Base Sepolia',
      isTestnet: true,
      rpcUrl: 'https://sepolia.base.org', // No API key needed
      requiresApiKey: false,
      pimlico: {
        supported: true,
        ...buildPimlicoUrls(84532, pimlicoKey),
      },
      gasConfig: {
        maxFeePerGas: BigInt(40000000000), // 40 gwei (increased for complex deployments)
        maxPriorityFeePerGas: BigInt(5000000000), // 5 gwei (increased)
      },
      circleNetworkType: 'BASE-SEPOLIA',
      explorerUrl: 'https://sepolia.basescan.org',
    },
  };
}

/**
 * Get configuration for a specific chain ID
 */
export function getNetworkConfig(chainId: number): NetworkConfig {
  const configs = getNetworkConfigs();
  const config = configs[chainId];
  
  if (!config) {
    throw new Error(`Network configuration not found for chain ID: ${chainId}`);
  }
  
  return config;
}

/**
 * Get all supported chain IDs
 */
export function getSupportedChainIds(): number[] {
  return Object.keys(getNetworkConfigs()).map(Number);
}

/**
 * Get all testnet chain IDs
 */
export function getTestnetChainIds(): number[] {
  return Object.values(getNetworkConfigs())
    .filter(config => config.isTestnet)
    .map(config => config.chainId);
}

/**
 * Get all mainnet chain IDs
 */
export function getMainnetChainIds(): number[] {
  return Object.values(getNetworkConfigs())
    .filter(config => !config.isTestnet)
    .map(config => config.chainId);
}

/**
 * Get all Pimlico-supported chain IDs
 */
export function getPimlicoSupportedChainIds(): number[] {
  return Object.values(getNetworkConfigs())
    .filter(config => config.pimlico.supported)
    .map(config => config.chainId);
}

/**
 * Check if a chain ID is supported
 */
export function isChainSupported(chainId: number): boolean {
  return chainId in getNetworkConfigs();
}

/**
 * Check if Pimlico is supported for a chain
 */
export function isPimlicoSupportedForChain(chainId: number): boolean {
  const config = getNetworkConfigs()[chainId];
  return config?.pimlico.supported ?? false;
}

/**
 * Get fallback network for development/testing
 */
export function getFallbackNetwork(): NetworkConfig {
  return getNetworkConfig(84532); // Base Sepolia as fallback
} 