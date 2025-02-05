import { getSession } from '@auth0/nextjs-auth0';
import { NextResponse } from 'next/server';
import { getAPI, updateAPISession } from '@/lib/api-instance';
import type { AccountRequest } from '@/types/api';

/**
 * GET /api/account
 * Retrieves the current user's account information
 */
export async function GET() {
  try {
    const session = await getSession();
    if (!session?.user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }

    updateAPISession(session);
    const api = getAPI();
    const accountData = await api.accounts.getAccountDetails();

    return NextResponse.json(accountData);
  } catch (error) {
    console.error('Error fetching account:', error);
    return NextResponse.json({ error: 'Failed to fetch account details' }, { status: 500 });
  }
}

/**
 * PUT /api/account
 * Updates the current user's account information
 */
export async function PUT(request: Request) {
  try {
    const session = await getSession();
    if (!session?.user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }

    const body = (await request.json()) as AccountRequest;
    updateAPISession(session);
    const api = getAPI();
    const accountData = await api.accounts.updateAccount(body);

    return NextResponse.json(accountData);
  } catch (error) {
    console.error('Error updating account:', error);
    return NextResponse.json({ error: 'Failed to update account' }, { status: 500 });
  }
}
