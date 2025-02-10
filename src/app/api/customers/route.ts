import { NextResponse } from 'next/server';
import { getAPI } from '@/lib/api-instance';
import type { CustomerRequest } from '@/types/api';

/**
 * GET /api/customers
 * Gets all customers for the current account
 */
export async function GET() {
  try {
    const api = await getAPI();
    const customers = await api.customers.getCustomers();

    return NextResponse.json(customers);
  } catch (error) {
    if (error instanceof Error && error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }
    console.error('Error getting customers:', error);
    return NextResponse.json({ error: 'Failed to get customers' }, { status: 500 });
  }
}

/**
 * POST /api/customers
 * Creates a new customer
 */
export async function POST(request: Request) {
  try {
    const body = (await request.json()) as CustomerRequest;

    const api = await getAPI();
    const customer = await api.customers.createCustomer(body);

    return NextResponse.json(customer);
  } catch (error) {
    if (error instanceof Error && error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }
    console.error('Error creating customer:', error);
    return NextResponse.json({ error: 'Failed to create customer' }, { status: 500 });
  }
}
