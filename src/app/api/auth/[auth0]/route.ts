import { handleAuth, handleCallback } from '@auth0/nextjs-auth0';
import { Session, AfterCallbackAppRoute } from '@auth0/nextjs-auth0';
import { CypheraAPI } from '@/services/api';
import { AccountType } from '@/types/api';

/**
 * Custom callback handler that creates a user account after successful Auth0 registration
 * and initializes the user context with essential IDs
 */
const afterCallback: AfterCallbackAppRoute = async (req: Request, session: Session) => {
  // Only proceed if this is a new user
  if (session.user?.sub && !session.user.app_metadata?.accountCreated) {
    const api = new CypheraAPI();

    try {
      // Sign in to Cyphera system
      const resp = await api.signIn({
        name: session.user.name || session.user.email || '',
        account_type: AccountType.MERCHANT,
        metadata: {
          ownerAuth0Id: session.user.sub,
          email: session.user.email,
        },
      });

      // Store essential IDs in the session for the client context
      session.user.user_id = resp.user.id;
      session.user.account_id = resp.account.id;
      session.user.workspace_id = resp.workspaces[0].id;
      session.user.account_data = resp;
      session.user.finished_onboarding = resp.account.finished_onboarding;
    } catch (error) {
      console.error('Failed to create Cyphera account:', error);
    }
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
