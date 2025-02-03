import { handleAuth, handleCallback } from '@auth0/nextjs-auth0';
import type { AfterCallbackAppRoute, Session } from '@auth0/nextjs-auth0';
import { getAPI, updateAPISession } from '@/lib/api-instance';
import type { FullAccountResponse } from '@/types/api';

const afterCallback: AfterCallbackAppRoute = async (req: Request, session: Session) => {
  if (!session?.user) return session;

  updateAPISession(session);
  const api = getAPI();

  try {
    // Get full account details which includes user, account, and workspace info
    const accountData = (await api.accounts.getAccountDetails()) as FullAccountResponse;

    // Update session with essential IDs
    session.user.user_id = accountData.user.id;
    session.user.account_id = accountData.account.id;
    session.user.workspace_id = accountData.workspaces[0].id;
    session.user.account_data = accountData;
  } catch (error) {
    console.error('Error fetching user data:', error);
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
