'use server';

import { getAPIContext } from '@/lib/cyphera-api/server-api';
import { Transaction } from '@/types/api'; // Use the correct type from api types
import { requireAuth } from '@/lib/auth/require-auth';

/**
 * Server Action to fetch Circle wallet transactions.
 */
export async function getWalletTransactionsAction(walletId: string): Promise<Transaction[]> {
  await requireAuth(); // Ensure user is authenticated
  if (!walletId) {
    console.error('getWalletTransactionsAction: Wallet ID is required');
    throw new Error('Wallet ID is required');
  }

  try {
    const { api, userContext } = await getAPIContext();
    // Pass context and walletId
    const transactions = await api.transactions.getCircleWalletTransactions(userContext, walletId);
    // Ensure the return type matches Promise<Transaction[]>
    // The service method currently returns Promise<any[]>, needs adjustment or casting
    // Assuming the backend returns data conforming to Transaction interface
    return transactions as Transaction[];
  } catch (error) {
    console.error('Failed to fetch Circle wallet transactions via action:', error);
    // Re-throw the error to be handled by the client component
    throw new Error(error instanceof Error ? error.message : 'Failed to fetch transactions');
  }
}
