import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';

export async function POST() {
  try {
    // Clear Web3Auth session cookies
    const cookieStore = cookies();

    // Clear any Web3Auth related cookies
    cookieStore.delete('web3auth_token');
    cookieStore.delete('web3auth_session');

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Logout failed:', error);
    return NextResponse.json({ error: 'Failed to logout' }, { status: 500 });
  }
}
