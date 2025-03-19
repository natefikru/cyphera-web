import { type Hex, toHex, type Address } from 'viem';
import { randomBytes } from 'crypto';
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
  return toHex(randomBytes(8));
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
  return JSON.stringify(
    {
      ...delegation,
      salt: delegation.salt.toString(),
    },
    null,
    2
  );
}

/**
 * Helper function to get or generate a product token ID
 * @param productId - The product ID
 * @returns A product token ID
 */
// TODO: actually get the product token ID from the product data
export function getProductTokenId(productId: string): string {
  // In a real implementation, this would fetch the token ID from product data
  // For now, we'll create a deterministic mock ID based on the product ID

  // First check if we have a stored token ID for this product
  try {
    // This is just a mock implementation
    // In real code, this would be retrieved from product metadata
    return `${productId}-token-default`;
  } catch (error) {
    console.warn('Could not retrieve product token ID, using fallback:', error);
    // Fallback to a mock ID
    return `${productId}-token-${Date.now()}`;
  }
}
