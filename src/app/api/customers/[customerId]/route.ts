import { getSession } from '@auth0/nextjs-auth0';
import { NextResponse } from 'next/server';
import { getAPI, updateAPISession } from '@/lib/api-instance';
import type { CustomerRequest } from '@/types/api';

/**
 * DELETE /api/customers/:customerId
 * Deletes a customer by ID
 */
export async function DELETE(request: Request, { params }: { params: { customerId: string } }) {
  try {
    const session = await getSession();
    if (!session?.user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }

    updateAPISession(session);
    const api = getAPI();
    await api.customers.deleteCustomer(params.customerId);

    // Return 204 No Content for successful deletion
    return new NextResponse(null, { status: 204 });
  } catch (error) {
    console.error('Error deleting customer:', error);
    return NextResponse.json({ error: 'Failed to delete customer' }, { status: 500 });
  }
}

/**
 * PUT /api/customers/:customerId
 * Updates a customer by ID
 */
export async function PUT(request: Request, { params }: { params: { customerId: string } }) {
  try {
    const session = await getSession();
    if (!session?.user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }

    const body = (await request.json()) as Partial<CustomerRequest>;

    updateAPISession(session);
    const api = getAPI();
    const updatedCustomer = await api.customers.updateCustomer(params.customerId, body);

    return NextResponse.json(updatedCustomer);
  } catch (error) {
    console.error('Error updating customer:', error);
    return NextResponse.json({ error: 'Failed to update customer' }, { status: 500 });
  }
}
