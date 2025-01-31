import { handleAuth, handleCallback } from '@auth0/nextjs-auth0';
import { Session, AfterCallbackAppRoute } from '@auth0/nextjs-auth0';
import { CypheraAPI } from '@/services/api';
import { AccountType } from '@/types/api';

/**
 * Custom callback handler that creates a user account after successful Auth0 registration
 */
const afterCallback: AfterCallbackAppRoute = async (req: Request, session: Session) => {
  // Only proceed if this is a new user (check Auth0 metadata or app_metadata)
  if (session.user?.sub && !session.user.app_metadata?.accountCreated) {
    const api = new CypheraAPI();

    try {
      // Create account in Cyphera system
      const resp = await api.initializeAccount({
        name: session.user.name || session.user.email || '',
        account_type: AccountType.MERCHANT,
        metadata: {
          ownerAuth0Id: session.user.sub,
          email: session.user.email,
        },
      });

      // Update the session with the new metadata
      session.user.app_metadata = {
        ...session.user.app_metadata,
        accountCreated: true,
        cypheraAccountId: resp.account.id,
        cypheraUserId: resp.user.id,
        cypheraWorkspaceId: resp.workspace.id,
        accountType: resp.account.account_type,
        finished_onboarding: resp.account.finished_onboarding,
      };

      // Add the API instance to the session
      session.api = api;
    } catch (error) {
      console.error('Failed to create Cyphera account:', error);
    }
  }

  // Set the returnTo path based on onboarding status
  if (!session.user?.app_metadata?.finished_onboarding) {
    session.returnTo = '/register';
  } else {
    session.returnTo = '/dashboard';
  }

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
