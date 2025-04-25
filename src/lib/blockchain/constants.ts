/**
 * Circle blockchain constants and utility functions
 */

export type BlockchainType = 'ETH' | 'MATIC' | 'ARB' | 'BASE';
export type BlockchainEnvironment = 'MAINNET' | 'TESTNET';

export interface BlockchainInfo {
  id: string;
  name: string;
  symbol: string;
  isTestnet: boolean;
  explorerBaseUrl: string;
}

/**
 * Supported blockchain networks for Circle wallets
 */
export const CIRCLE_BLOCKCHAINS = {
  // Mainnets
  'ETH-MAINNET': {
    id: 'ETH-MAINNET',
    name: 'Ethereum',
    symbol: 'ETH',
    isTestnet: false,
    explorerBaseUrl: 'https://etherscan.io',
  },
  'MATIC-MAINNET': {
    id: 'MATIC-MAINNET',
    name: 'Polygon',
    symbol: 'MATIC',
    isTestnet: false,
    explorerBaseUrl: 'https://polygonscan.com',
  },
  'ARB-MAINNET': {
    id: 'ARB-MAINNET',
    name: 'Arbitrum',
    symbol: 'ARB',
    isTestnet: false,
    explorerBaseUrl: 'https://arbiscan.io',
  },
  'BASE-MAINNET': {
    id: 'BASE-MAINNET',
    name: 'Base',
    symbol: 'ETH',
    isTestnet: false,
    explorerBaseUrl: 'https://basescan.org',
  },

  // Testnets
  'ETH-TESTNET-SEPOLIA': {
    id: 'ETH-TESTNET-SEPOLIA',
    name: 'Ethereum Sepolia',
    symbol: 'ETH',
    isTestnet: true,
    explorerBaseUrl: 'https://sepolia.etherscan.io',
  },
  'MATIC-MUMBAI': {
    id: 'MATIC-MUMBAI',
    name: 'Polygon Mumbai',
    symbol: 'MATIC',
    isTestnet: true,
    explorerBaseUrl: 'https://mumbai.polygonscan.com',
  },
  'ARB-TESTNET-SEPOLIA': {
    id: 'ARB-TESTNET-SEPOLIA',
    name: 'Arbitrum Sepolia',
    symbol: 'ARB',
    isTestnet: true,
    explorerBaseUrl: 'https://sepolia.arbiscan.io',
  },
  'BASE-TESTNET-SEPOLIA': {
    id: 'BASE-TESTNET-SEPOLIA',
    name: 'Base Sepolia',
    symbol: 'ETH',
    isTestnet: true,
    explorerBaseUrl: 'https://sepolia.basescan.org',
  },
} as const;

/**
 * Array of blockchain IDs for testnet networks
 */
export const TESTNET_BLOCKCHAINS = [
  'ETH-TESTNET-SEPOLIA',
  'MATIC-MUMBAI',
  'ARB-TESTNET-SEPOLIA',
  'BASE-TESTNET-SEPOLIA',
] as const;

/**
 * Array of blockchain IDs for mainnet networks
 */
export const MAINNET_BLOCKCHAINS = [
  'ETH-MAINNET',
  'MATIC-MAINNET',
  'ARB-MAINNET',
  'BASE-MAINNET',
] as const;

/**
 * Type for all blockchain IDs
 */
export type CircleBlockchainId = keyof typeof CIRCLE_BLOCKCHAINS;

/**
 * Get the blockchain information object from a blockchain ID
 * @param blockchainId - The blockchain ID to lookup
 * @returns The blockchain information object or undefined if not found
 */
export function getBlockchainInfo(blockchainId: string): BlockchainInfo | undefined {
  return CIRCLE_BLOCKCHAINS[blockchainId as CircleBlockchainId];
}

/**
 * Get the explorer URL for a transaction on a specific blockchain
 * @param blockchainId - The blockchain ID
 * @param txHash - The transaction hash
 * @returns The explorer URL for the transaction
 */
export function getExplorerUrl(blockchainId: string, txHash: string): string {
  const blockchain = getBlockchainInfo(blockchainId);
  if (!blockchain) return '';

  return `${blockchain.explorerBaseUrl}/tx/${txHash}`;
}

/**
 * Get the explorer URL for an address on a specific blockchain
 * @param blockchainId - The blockchain ID
 * @param address - The wallet address
 * @returns The explorer URL for the address
 */
export function getAddressExplorerUrl(blockchainId: string, address: string): string {
  const blockchain = getBlockchainInfo(blockchainId);
  if (!blockchain) return '';

  return `${blockchain.explorerBaseUrl}/address/${address}`;
}

/**
 * Format a wallet address for display (shortening with ellipsis)
 * @param address - The wallet address to format
 * @param prefixLength - Number of characters to show at the start
 * @param suffixLength - Number of characters to show at the end
 * @returns The formatted address
 */
export function formatAddress(
  address: string,
  prefixLength: number = 6,
  suffixLength: number = 4
): string {
  if (!address) return '';
  if (address.length <= prefixLength + suffixLength) return address;

  return `${address.substring(0, prefixLength)}...${address.substring(address.length - suffixLength)}`;
}

/**
 * Extract blockchain identifier from a Circle wallet ID
 * @param walletId - Circle wallet ID (e.g., "ETH-SEPOLIA:0x1234...")
 * @returns The blockchain identifier or empty string if not found
 */
export function getBlockchainFromWalletId(walletId: string): string {
  if (!walletId || !walletId.includes(':')) return '';
  return walletId.split(':')[0];
}
