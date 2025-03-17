import { type Hex, toHex } from 'viem';
import { randomBytes } from 'crypto';

/**
 * Generates a random salt value
 * @returns A hex string
 */
export function createSalt(): Hex {
  return toHex(randomBytes(8));
}

/**
 * Formats a private key to ensure it has the correct format
 * @param key The private key to format
 * @returns A properly formatted private key with 0x prefix
 */
export function formatPrivateKey(key: string): `0x${string}` {
  if (!key) {
    throw new Error('Private key is required');
  }
    
  // Remove any whitespace
  let formattedKey = key.trim();
    
  // Remove quotes if present
  if ((formattedKey.startsWith('"') && formattedKey.endsWith('"')) || 
      (formattedKey.startsWith("'") && formattedKey.endsWith("'"))) {
    formattedKey = formattedKey.slice(1, -1);
  }
    
  // Add 0x prefix if missing
  if (!formattedKey.startsWith('0x')) {
    formattedKey = `0x${formattedKey}`;
  }
    
  // Ensure it's a valid hex string
  if (!/^0x[0-9a-fA-F]+$/.test(formattedKey)) {
    throw new Error(`Invalid private key format: ${formattedKey.substring(0, 6)}...`);
  }
    
  return formattedKey as `0x${string}`;
} 