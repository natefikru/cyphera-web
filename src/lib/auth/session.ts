import { cookies } from 'next/headers';
import { createClient } from '@/lib/supabase/server';
import type { Session } from '@supabase/auth-helpers-nextjs';
import type { PostgrestSingleResponse } from '@supabase/supabase-js';
import type { CypheraUser } from '@/types/supabase';

/**
 * Extended Session type with our custom user properties
 */
export interface CypheraSession extends Omit<Session, 'user'> {
  user: CypheraUser;
}

/**
 * Gets the session from the server context
 * For use only in server components, server actions, and API routes
 */
export async function getSession(): Promise<CypheraSession | null> {
  cookies(); // Ensures cookies are accessed in server context
  const supabase = createClient();
  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (!session) return null;

  // Cast to our extended type that includes the metadata fields
  return session as unknown as CypheraSession;
}

/**
 * Gets the current user from the server context
 * For use only in server components, server actions, and API routes
 */
export async function getUser(): Promise<CypheraUser | null> {
  const session = await getSession();
  return session?.user ?? null;
}

/**
 * Gets the user profiles from the server context
 * For use only in server components, server actions, and API routes
 */
export async function getUserProfileById(userId: string): Promise<PostgrestSingleResponse<any>> {
  const supabase = createClient();

  return supabase.from('profiles').select('*').eq('id', userId).single();
}

/**
 * Gets the current user profiles from the server context
 * For use only in server components, server actions, and API routes
 */
export async function getCurrentUserProfile(): Promise<any | null> {
  const user = await getUser();
  if (!user) return null;

  const { data } = await getUserProfileById(user.id);
  return data;
}
