import { NextResponse } from 'next/server';
import { getAPIContext } from '@/lib/cyphera-api/server-api';
import { requireAuth } from '@/lib/auth/require-auth';
import type { AccountRequest } from '@/types/account';

/**
 * GET /api/accounts
 * Gets the current user's account details
 */
export async function GET() {
  try {
    await requireAuth();
    const { api, userContext } = await getAPIContext();
    const account = await api.accounts.getAccountDetails(userContext);
    return NextResponse.json(account);
  } catch (error) {
    if (error instanceof Error && error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }
    console.error('Error getting account:', error);
    const message = error instanceof Error ? error.message : 'Failed to get account';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

/**
 * PUT /api/accounts
 * Updates the current user's account details
 */
export async function PUT(request: Request) {
  try {
    await requireAuth();
    const body = (await request.json()) as Partial<AccountRequest>;

    const { api, userContext } = await getAPIContext();
    const account = await api.accounts.updateAccount(userContext, body);

    return NextResponse.json(account);
  } catch (error) {
    if (error instanceof Error && error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }
    console.error('Error updating account:', error);
    const message = error instanceof Error ? error.message : 'Failed to update account';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
