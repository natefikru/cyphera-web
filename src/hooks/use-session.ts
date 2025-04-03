'use client';

import { createClientComponentClient } from '@supabase/auth-helpers-nextjs';
import { useEffect, useState } from 'react';

export interface ClientSession {
  user: {
    id: string;
    email?: string;
    user_id?: string;
    account_id?: string;
    workspace_id?: string;
    user_metadata?: Record<string, any>;
    access_token?: string;
    // Circle-specific fields will be added later
    circleUserToken?: string;
    circleEncryptionKey?: string;
  } | null;
}

/**
 * Client-side hook for accessing the user session
 * This is for use in client components where getServerSession cannot be used
 */
export function useSession() {
  const [session, setSession] = useState<ClientSession | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const supabase = createClientComponentClient();

    async function getSession() {
      try {
        setIsLoading(true);

        // First get the user
        const {
          data: { user },
          error: userError,
        } = await supabase.auth.getUser();

        if (userError || !user) {
          setSession(null);
          return;
        }

        // Then get the session
        const {
          data: { session: authSession },
          error: sessionError,
        } = await supabase.auth.getSession();

        if (sessionError || !authSession) {
          setSession(null);
          return;
        }

        // Extract metadata values
        const { user_metadata: { user_id, account_id, workspace_id, ...remainingMetadata } = {} } =
          user;

        setSession({
          user: {
            ...user,
            user_id,
            account_id,
            workspace_id,
            access_token: authSession.access_token,
            user_metadata: remainingMetadata,
          },
        });
      } catch (error) {
        console.error('Error getting session:', error);
        setSession(null);
      } finally {
        setIsLoading(false);
      }
    }

    getSession();

    // Subscribe to auth changes
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(() => {
      getSession();
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  return { session, isLoading };
}
