import { type Hex, toHex, type Address } from 'viem';
import {
  createRootDelegation,
  MetaMaskSmartAccount,
  type DelegationStruct as MetaMaskDelegationStruct,
  Implementation,
} from '@metamask-private/delegator-core-viem';

/**
 * Generates a random salt value
 * @returns A hex string
 */
export function createSalt(): Hex {
  // Check if window is defined (browser environment)
  if (typeof window !== 'undefined' && window.crypto) {
    // Use browser's native crypto API
    const array = new Uint8Array(8);
    window.crypto.getRandomValues(array);
    return toHex(array);
  } else {
    // Fallback for non-browser environments or when crypto API is unavailable
    // Generate a deterministic but random-looking value based on current time
    const timestamp = Date.now().toString();
    // Create a simple hash of the timestamp
    let hash = 0;
    for (let i = 0; i < timestamp.length; i++) {
      hash = (hash << 5) - hash + timestamp.charCodeAt(i);
      hash = hash & hash; // Convert to 32bit integer
    }
    // Convert to hex string of appropriate length
    const hexHash = Math.abs(hash).toString(16).padStart(16, '0');
    return `0x${hexHash}` as Hex;
  }
}

/**
 * Creates and signs a delegation from a user's wallet or smart account
 * @param userAccount - The address of the user's wallet
 * @param targetAddress - The address to delegate to (merchant wallet)
 * @param smartAccount - Optional smart account to use for delegation
 * @returns A promise that resolves to the signed delegation
 */
export async function createAndSignDelegation(
  smartAccount: MetaMaskSmartAccount<Implementation>,
  targetAddress: Address
): Promise<MetaMaskDelegationStruct> {
  try {
    // Make sure the smart account is provided
    if (!smartAccount) {
      throw new Error('Smart account is required for delegation');
    }

    // Make sure the target address is provided
    if (!targetAddress) {
      throw new Error('Target address is required for delegation');
    }
    // Create a root delegation with no caveats using the MetaMask delegation toolkit
    const delegation = createRootDelegation(
      targetAddress, // The address to delegate to (Cyphera admin wallet address)
      smartAccount.address, // The address to delegate from (subscriber's smart account address)
      [] // No caveats for this demo
    );

    // If a smart account is provided, use it to sign the delegation

    console.log('Signing delegation with smart account');

    // Use the smart account's signDelegation method directly
    // This handles getting the delegation hash and signing it properly
    const signature = (await smartAccount.signDelegation({
      delegation,
    })) as Hex;

    console.log('Delegation signed with smart account');

    // Return the signed delegation
    return {
      ...delegation,
      signature,
    };
  } catch (error) {
    console.error('Error creating delegation:', error);
    throw new Error(error instanceof Error ? error.message : 'Failed to create delegation');
  }
}

/**
 * Formats a delegation for display
 * @param delegation - The delegation to format
 * @returns A formatted string representation of the delegation
 */
export function formatDelegation(delegation: MetaMaskDelegationStruct): string {
  // Custom replacer function to handle BigInt serialization
  const replacer = (key: string, value: any) => {
    if (typeof value === 'bigint') {
      return value.toString();
    }
    return value;
  };

  return JSON.stringify(delegation, replacer, 2);
}
