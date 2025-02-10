import { createClient } from '@/lib/supabase/server';

export async function getServerSession() {
  const supabase = createClient();

  // First get the user to authenticate the session
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    console.error('Error getting user:', userError);
    return null;
  }

  // Then get the session for the access token
  const {
    data: { session },
    error: sessionError,
  } = await supabase.auth.getSession();

  if (sessionError || !session) {
    console.error('Error getting session:', sessionError);
    return null;
  }

  // Extract metadata values
  const {
    user_metadata: { user_id, account_id, workspace_id, account_data, ...remainingMetadata } = {},
  } = user;

  return {
    user: {
      ...user,
      // Place these at the top level of user object
      user_id,
      account_id,
      workspace_id,
      account_data,
      // Add access token
      access_token: session.access_token,
      // Keep remaining metadata in the metadata field
      user_metadata: remainingMetadata,
    },
  };
}

// Helper to check if user is authenticated in API routes
export async function requireAuth() {
  const session = await getServerSession();

  if (!session?.user) {
    throw new Error('Unauthorized');
  }

  return session;
}
