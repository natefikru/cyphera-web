/**
 * Blockchain constants and utility functions
 * NOTE: Hardcoded blockchain data (CIRCLE_BLOCKCHAINS) and related functions
 * (getExplorerUrl, getAddressExplorerUrl, getBlockchainInfo) have been removed
 * as this data should now be fetched dynamically from the API.
 * Use `generateExplorerLink` from `@/lib/utils/explorers` for explorer URLs.
 */

// Keep generic types for now, might be superseded by API types
export type BlockchainType = 'ETH' | 'MATIC' | 'ARB' | 'BASE';
export type BlockchainEnvironment = 'MAINNET' | 'TESTNET';

// Removed BlockchainInfo interface

// Removed CIRCLE_BLOCKCHAINS constant

// Removed TESTNET_BLOCKCHAINS array

// Removed MAINNET_BLOCKCHAINS array

// Removed CircleBlockchainId type

// Removed getBlockchainInfo function

// Removed getExplorerUrl function

// Removed getAddressExplorerUrl function

/**
 * Format a wallet address for display (shortening with ellipsis)
 * @param address - The wallet address to format
 * @param prefixLength - Number of characters to show at the start
 * @param suffixLength - Number of characters to show at the end
 * @returns The formatted address
 */
export function formatAddress(
  address: string | undefined | null, // Allow undefined/null
  prefixLength: number = 6,
  suffixLength: number = 4
): string {
  if (!address) return ''; // Return empty string for null/undefined
  if (address.length <= prefixLength + suffixLength) return address;

  return `${address.substring(0, prefixLength)}...${address.substring(address.length - suffixLength)}`;
}

/**
 * Extract blockchain identifier from a Circle wallet ID
 * @param walletId - Circle wallet ID (e.g., "ETH-SEPOLIA:0x1234...")
 * @returns The blockchain identifier or empty string if not found
 */
export function getBlockchainFromCircleWalletId(walletId: string): string {
  if (!walletId || !walletId.includes(':')) return '';
  return walletId.split(':')[0];
}
