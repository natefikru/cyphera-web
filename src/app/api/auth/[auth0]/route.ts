import { handleAuth, handleCallback } from '@auth0/nextjs-auth0';
import { Session, AfterCallbackAppRoute } from '@auth0/nextjs-auth0';
import { CypheraAPI } from '@/services/api';
import { AccountType } from '@/types/api';
import { NextRequest } from 'next/server';

/**
 * Custom callback handler that creates a user account after successful Auth0 registration
 */
const afterCallback: AfterCallbackAppRoute = async (req: Request, session: Session) => {
  // Only proceed if this is a new user (check Auth0 metadata or app_metadata)
  if (session.user?.sub && !session.user.app_metadata?.accountCreated) {
    const api = new CypheraAPI();

    try {
      // Create account in Cyphera system
      const response = await api.createAccount({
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
        cypheraAccountId: response.account.id,
        cypheraUserId: response.user.id,
        cypheraWorkspaceId: response.workspace.id,
        accountType: response.account.account_type,
      };

      console.log('session', session);
    } catch (error) {
      console.error('Failed to create Cyphera account:', error);
      // You might want to handle this error differently
      // For now, we'll let the user continue but log the error
    }
  }

  return session;
};

// Create an instance of the auth handler
const auth0Handler = handleAuth({
  callback: handleCallback({
    afterCallback,
  }),
});

// Export route handlers for Next.js App Router
export async function GET(req: NextRequest, { params }: { params: { auth0: string } }) {
  if (!auth0Handler[params.auth0]) {
    return new Response('Not Found', { status: 404 });
  }
  return auth0Handler[params.auth0](req);
}

// Handle POST requests for logout
export async function POST(req: NextRequest, { params }: { params: { auth0: string } }) {
  if (!auth0Handler[params.auth0]) {
    return new Response('Not Found', { status: 404 });
  }
  return auth0Handler[params.auth0](req);
}
