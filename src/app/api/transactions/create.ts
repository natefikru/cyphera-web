'use server';

// Import both context and base API getters
import { getAPIContext } from '@/lib/cyphera-api/server-api';
import { getBaseAPI } from '@/lib/cyphera-api/api-instance';
import { CircleTransactionFeeLevel } from '@/types/api';

/**
 * Validate a blockchain address
 */
export async function validateAddress(address: string, blockchain: string) {
  try {
    // Uses public headers, so getBaseAPI is appropriate
    const api = getBaseAPI();
    return await api.transactions.validateAddress(address, blockchain);
  } catch (error) {
    console.error('Address validation failed:', error);
    // Consider returning the error message for better client feedback
    return {
      isValid: false,
      error: error instanceof Error ? error.message : 'Unknown validation error',
    };
  }
}

/**
 * Estimate transaction fee
 */
export async function estimateTransactionFee(params: {
  wallet_id: string;
  destination_address: string;
  amount: string;
  blockchain: string;
  token_id?: string;
}) {
  try {
    // Uses public headers, so getBaseAPI is appropriate
    const api = getBaseAPI();
    return await api.transactions.estimateTransactionFee(params);
  } catch (error) {
    console.error('Fee estimation failed:', error);
    // Re-throw for the client to handle
    throw new Error(error instanceof Error ? error.message : 'Failed to estimate transaction fee');
  }
}

/**
 * Create a new transaction
 */
export async function createTransaction(params: {
  wallet_id: string;
  destination_address: string;
  amounts: string[];
  fee_level: CircleTransactionFeeLevel;
  token_id?: string;
  ref_id: string;
}) {
  try {
    // Requires authentication context
    const { api, userContext } = await getAPIContext();
    // Pass userContext
    return await api.transactions.createCircleTransaction(userContext, params);
  } catch (error) {
    console.error('Transaction creation failed:', error);
    // Re-throw for the client to handle
    throw new Error(error instanceof Error ? error.message : 'Failed to create transaction');
  }
}
