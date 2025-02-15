import { createActaLinkClient } from '@/services/actalink/api';
import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { address, message, signature, nonce, isLogin } = body;

    if (!address || !message || !signature || !nonce) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const actaLink = createActaLinkClient();
    const authData = { address, message, signature, nonce };

    const { responseData, cookies: authCookies } = isLogin
      ? await actaLink.login(authData)
      : await actaLink.register(authData);

    // Set cookies from ActaLink response
    if (authCookies) {
      const cookieStore = cookies();
      authCookies.split(';').forEach((cookie) => {
        const [name, ...rest] = cookie.split('=');
        cookieStore.set(name.trim(), rest.join('=').trim());
      });
    }

    return NextResponse.json(responseData);
  } catch (error) {
    console.error('Authentication failed:', error);
    return NextResponse.json({ error: 'Authentication failed' }, { status: 500 });
  }
}
