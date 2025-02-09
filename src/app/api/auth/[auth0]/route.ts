import { handleAuth, handleCallback } from '@auth0/nextjs-auth0';
import type { AfterCallbackAppRoute, Session } from '@auth0/nextjs-auth0';
import { getAPI, updateAPISession } from '@/lib/api-instance';
import { AccountType } from '@/types/api';

// Debug logging for environment variables in the API route
console.log('Auth0 API Route Environment Variables:');
console.log('AUTH0_SECRET exists:', !!process.env.AUTH0_SECRET);
console.log('AUTH0_BASE_URL:', process.env.AUTH0_BASE_URL);

const afterCallback: AfterCallbackAppRoute = async (req: Request, session: Session) => {
  console.log('Auth0 Callback Started');
  if (!session?.user) {
    console.log('No user in session');
    return session;
  }

  console.log('Updating API session');
  updateAPISession(session);
  const api = getAPI();

  try {
    console.log('Attempting to sign in user');
    // Sign in or create account in Cyphera system if it doesn't exist
    const response = await api.accounts.signIn({
      name: session.user.name || session.user.email || '',
      account_type: AccountType.MERCHANT,
      metadata: {
        ownerAuth0Id: session.user.sub,
        email: session.user.email,
      },
    });

    console.log('Sign in successful, updating session');
    // Update session with essential IDs
    session.user.user_id = response.user.id;
    session.user.account_id = response.account.id;
    session.user.workspace_id = response.workspaces[0].id;
    session.user.account_data = response;
  } catch (error) {
    console.error('Error in afterCallback:', error);
  }

  // Always redirect to home - the middleware will handle proper routing
  session.returnTo = '/';
  console.log('Callback completed, returning session');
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
