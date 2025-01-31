import { getSession } from '@auth0/nextjs-auth0';
import { NextRequest, NextResponse } from 'next/server';
import { CypheraAPI } from '@/services/api';
import { AccountRequest } from '@/types/api';

/**
 * GET /api/account
 * Retrieves the current user's account information
 */
export async function GET() {
  try {
    const session = await getSession();
    if (!session?.user) {
      return new NextResponse('Unauthorized', { status: 401 });
    }

    const api = new CypheraAPI();

    if (!session.accessToken) {
      return new NextResponse('No access token found', { status: 401 });
    }

    api.setRequestData(session);
    const accountData = await api.getAccount();

    return NextResponse.json(accountData);
  } catch (error) {
    console.error('Failed to get account information:', error);
    return NextResponse.json(
      { message: error instanceof Error ? error.message : 'Internal Server Error' },
      { status: 500 }
    );
  }
}

/**
 * PUT /api/account
 * Updates the current user's account information
 */
export async function PUT(request: NextRequest) {
  try {
    const session = await getSession();
    if (!session?.user) {
      return new NextResponse('Unauthorized', { status: 401 });
    }

    if (!session.accessToken) {
      return new NextResponse('No access token found', { status: 401 });
    }

    const data: AccountRequest = await request.json();
    const api = new CypheraAPI();
    api.setRequestData(session);

    const accountData = await api.updateAccount(data);
    return NextResponse.json(accountData);
  } catch (error) {
    console.error('Failed to update account information:', error);
    return NextResponse.json(
      { message: error instanceof Error ? error.message : 'Internal Server Error' },
      { status: 500 }
    );
  }
}
