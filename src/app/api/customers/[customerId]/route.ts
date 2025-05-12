import { NextResponse } from 'next/server';
import { getAPIContext } from '@/lib/cyphera-api/server-api';
import { requireAuth } from '@/lib/auth/require-auth';

interface RouteParams {
  params: {
    customerId: string;
  };
}

/**
 * GET /api/customers/[customerId]
 * Gets a specific customer by ID
 */
export async function GET(_: Request, { params }: RouteParams) {
  try {
    await requireAuth();
    const { api, userContext } = await getAPIContext();
    const customer = await api.customers.getCustomerById(userContext, params.customerId);
    return NextResponse.json(customer);
  } catch (error) {
    if (error instanceof Error && error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }
    console.error('Error getting customer:', error);
    return NextResponse.json({ error: 'Failed to get customer' }, { status: 500 });
  }
}

/**
 * DELETE /api/customers/[customerId]
 * Deletes a specific customer by ID
 */
export async function DELETE(_: Request, { params }: RouteParams) {
  try {
    await requireAuth();
    const { api, userContext } = await getAPIContext();
    await api.customers.deleteCustomer(userContext, params.customerId);

    // Return 204 No Content for successful deletion
    return new NextResponse(null, { status: 204 });
  } catch (error) {
    if (error instanceof Error && error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }
    console.error('Error deleting customer:', error);
    return NextResponse.json({ error: 'Failed to delete customer' }, { status: 500 });
  }
}
