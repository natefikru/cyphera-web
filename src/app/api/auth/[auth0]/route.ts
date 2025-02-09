import { handleAuth, handleCallback } from '@auth0/nextjs-auth0';
import type { AfterCallbackAppRoute, Session } from '@auth0/nextjs-auth0';
import { getAPI, updateAPISession } from '@/lib/api-instance';
import { AccountType } from '@/types/api';

// Debug environment variables
const envDebug = {
  hasSecret: !!process.env.AUTH0_SECRET,
  secretLength: process.env.AUTH0_SECRET?.length,
  baseUrl: process.env.AUTH0_BASE_URL,
  issuerUrl: process.env.AUTH0_ISSUER_BASE_URL,
};

// Log environment variables
fetch('https://edge-logs.vercel.app', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ type: 'auth-route', ...envDebug }),
}).catch(() => {}); // Ignore fetch errors

const afterCallback: AfterCallbackAppRoute = async (req: Request, session: Session) => {
  if (!session?.user) {
    return session;
  }

  updateAPISession(session);
  const api = getAPI();

  try {
    // Sign in or create account in Cyphera system if it doesn't exist
    const response = await api.accounts.signIn({
      name: session.user.name || session.user.email || '',
      account_type: AccountType.MERCHANT,
      metadata: {
        ownerAuth0Id: session.user.sub,
        email: session.user.email,
      },
    });

    // Update session with essential IDs
    session.user.user_id = response.user.id;
    session.user.account_id = response.account.id;
    session.user.workspace_id = response.workspaces[0].id;
    session.user.account_data = response;
  } catch (error) {
    // Log error details
    await fetch('https://edge-logs.vercel.app', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'callback-error', error: error }),
    }).catch(() => {});
  }

  // Always redirect to home - the middleware will handle proper routing
  session.returnTo = '/';
  return session;
};

/**
 * Auth0 route handler with custom callback
 */
export const GET = handleAuth({
  callback: handleCallback({
    afterCallback,
  }),
});
