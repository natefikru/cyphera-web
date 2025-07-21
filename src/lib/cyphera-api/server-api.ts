import { NextRequest } from 'next/server';
import { CypheraAPIClient } from '@/services/cyphera-api';
import { sessionStore } from '@/lib/auth/session-store';

export interface UserRequestContext {
  access_token: string;
  account_id?: string;
  user_id?: string;
  workspace_id?: string;
}

/**
 * Extract API context from session store (for API routes)
 * This replaces the previous middleware-based injection approach
 */
export async function getAPIContextFromSession(request: NextRequest) {
  // Get session ID from cookie
  const sessionCookie = request.cookies.get('cyphera-session');

  console.log(
    '🔍 [Session Debug] All cookies:',
    request.cookies.getAll().map((c) => ({ name: c.name, value: c.value.substring(0, 20) + '...' }))
  );

  if (!sessionCookie) {
    console.log('❌ [Session Debug] No session cookie found');
    throw new Error('No session cookie found');
  }

  const sessionId = sessionCookie.value;
  console.log('🔍 [Session Debug] Found session cookie:', sessionId.substring(0, 20) + '...');

  // Look up session in store
  const session = sessionStore.getSession(sessionId);

  if (!session) {
    console.log(
      '❌ [Session Debug] Session not found in store for ID:',
      sessionId.substring(0, 20) + '...'
    );
    console.log('🔍 [Session Debug] Session store stats:', sessionStore.getStats());
    throw new Error('Session not found or expired');
  }

  console.log('✅ [Session Debug] Found session for user:', session.email);

  // Create user context from session data
  const userContext: UserRequestContext = {
    access_token: session.access_token,
    account_id: session.account_id,
    user_id: session.user_id,
    workspace_id: session.workspace_id,
  };

  // Create API client instance
  const api = new CypheraAPIClient();

  return { api, userContext };
}

/**
 * LEGACY: Extract API context from request headers (for middleware-injected requests)
 * This is kept for backward compatibility but should be replaced with getAPIContextFromSession
 */
export async function getAPIContext(request: NextRequest) {
  // Get headers from the request
  const headers = request.headers;

  // Extract authorization header
  const authHeader = headers.get('authorization');

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw new Error('No valid authorization header found');
  }

  // Extract JWT token from Authorization header
  const accessToken = authHeader.replace('Bearer ', '');

  // Extract context headers that were injected by middleware
  const accountId = headers.get('x-account-id');
  const userId = headers.get('x-user-id');
  const workspaceId = headers.get('x-workspace-id');

  // Create user context
  const userContext: UserRequestContext = {
    access_token: accessToken,
    account_id: accountId || undefined,
    user_id: userId || undefined,
    workspace_id: workspaceId || undefined,
  };

  // Validate that we have the required access token
  if (!userContext.access_token) {
    throw new Error('Missing access token in context');
  }

  // Create API client instance
  const api = new CypheraAPIClient();

  return { api, userContext };
}
