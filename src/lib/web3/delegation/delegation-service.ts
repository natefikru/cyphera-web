import { type Address, type Hex } from 'viem';
import { type DelegationStruct } from './types';
import { 
  createRootDelegation, 
  signDelegation,
  getDelegationHashOffchain
} from '@metamask-private/delegator-core-viem';
import { toHex } from 'viem/utils';
import { getWalletClient } from 'wagmi/actions';
import { config } from '@/lib/web3/config';

/**
 * Creates and signs a delegation from a user's wallet or smart account
 * @param userAccount - The address of the user's wallet
 * @param targetAddress - The address to delegate to (merchant wallet)
 * @param smartAccount - Optional smart account to use for delegation
 * @returns A promise that resolves to the signed delegation
 */
export async function createAndSignDelegation(
  userAccount: { address: Address },
  targetAddress: Address,
  smartAccount?: any
): Promise<DelegationStruct> {
  try {
    // Use the smart account address if provided, otherwise use the user's EOA address
    const userAddress = smartAccount ? smartAccount.address : userAccount.address;
    console.log('Using address for delegation:', userAddress);

    // Create a root delegation with no caveats using the MetaMask delegation toolkit
    const delegation = createRootDelegation(
      targetAddress,
      userAddress,
      [] // No caveats for this demo
    );

    let signature: Hex;

    // If a smart account is provided, use it to sign the delegation
    if (smartAccount) {
      console.log('Signing delegation with smart account');
      
      // Get the delegation hash for signing
      const delegationHash = getDelegationHashOffchain(delegation);
      
      // Sign the delegation using the smart account
      // The signDelegation function requires the delegation, smart account, and additional parameters
      signature = await smartAccount.signMessage({
        message: { raw: delegationHash },
      }) as Hex;
      
      console.log('Delegation signed with smart account');
    } else {
      console.log('Signing delegation with EOA wallet');
      
      // Get the wallet client for signing with EOA
      const walletClient = await getWalletClient(config);
      if (!walletClient) {
        throw new Error('Wallet client not available');
      }

      // Get the delegation hash for signing
      const delegationHash = getDelegationHashOffchain(delegation);
      
      // Sign the delegation using the user's wallet
      signature = await walletClient.signMessage({
        message: { raw: delegationHash },
        account: userAccount.address,
      }) as Hex;
      
      console.log('Delegation signed with EOA wallet');
    }
    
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
export function formatDelegation(delegation: DelegationStruct): string {
  return JSON.stringify(
    {
      ...delegation,
      salt: delegation.salt.toString(),
    },
    null,
    2
  );
} 