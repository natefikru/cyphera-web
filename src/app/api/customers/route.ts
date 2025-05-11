import { NextResponse } from 'next/server';
import { getAPIContext } from '@/lib/cyphera-api/server-api';

/**
 * GET /api/customers
 * Gets all customers for the current account
 */
export async function GET() {
  try {
    const { api, userContext } = await getAPIContext();
    const customers = await api.customers.getCustomers(userContext);

    return NextResponse.json(customers);
  } catch (error) {
    if (error instanceof Error && error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }
    console.error('Error getting customers:', error);
    return NextResponse.json({ error: 'Failed to get customers' }, { status: 500 });
  }
}
