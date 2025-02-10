import { NextResponse } from 'next/server';
import { getAPI } from '@/lib/api-instance';
import { requireAuth } from '@/lib/session';
import type { AccountRequest } from '@/types/api';

/**
 * GET /api/accounts
 * Gets the current user's account details
 */
export async function GET() {
  try {
    await requireAuth();
    const api = await getAPI();
    const account = await api.accounts.getAccountDetails();
    return NextResponse.json(account);
  } catch (error) {
    if (error instanceof Error && error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }
    console.error('Error getting account:', error);
    return NextResponse.json({ error: 'Failed to get account' }, { status: 500 });
  }
}

/**
 * PUT /api/accounts
 * Updates the current user's account details
 */
export async function PUT(request: Request) {
  try {
    await requireAuth();
    const body = (await request.json()) as AccountRequest;

    const api = await getAPI();
    const account = await api.accounts.updateAccount(body);

    return NextResponse.json(account);
  } catch (error) {
    if (error instanceof Error && error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }
    console.error('Error updating account:', error);
    return NextResponse.json({ error: 'Failed to update account' }, { status: 500 });
  }
}
