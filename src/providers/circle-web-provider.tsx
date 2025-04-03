'use client';

import { createContext, useContext, useEffect, useState } from 'react';
import {
  initiateUserControlledWalletsClient,
  CircleUserControlledWalletsClient,
} from '@circle-fin/user-controlled-wallets';
import { CircleContext, CircleProviderProps } from '@/types/circle';
import { useSession } from '@/hooks/use-session';

// Get the API key from environment variables
const apiKey = process.env.NEXT_PUBLIC_CIRCLE_API_KEY ?? '';

// Create the context with a default value
const CircleWebContext = createContext<CircleContext>({
  client: undefined,
  isAuthenticated: false,
});

/**
 * CircleWebProvider component
 * Initializes and provides the Circle Web SDK client for direct client-side operations
 */
export function CircleWebProvider({ children }: CircleProviderProps) {
  const [client, setClient] = useState<CircleUserControlledWalletsClient | undefined>(undefined);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const { session } = useSession();

  // Fetch and set Circle user credentials
  useEffect(() => {
    const fetchAndSetCredentials = async () => {
      if (client && session?.user) {
        try {
          // First check if user has Circle credentials
          const userId = session.user.id;

          // Fetch credentials from backend
          const response = await fetch(`/api/circle/users/${userId}`);

          if (response.ok) {
            const circleUser = await response.json();

            console.log('circleUser', circleUser);

            // Try to authenticate using the token
            // try {
            //   await client.createUserPin({
            //     userToken: circleUser.token,
            //     encryptionKey: circleUser.encryptionKey,
            //   });
            //   console.log('Circle authentication successful');
            // } catch (authError) {
            //   console.error('Circle authentication error:', authError);
            //   // Still set authenticated if we have credentials
            //   // The user might need to re-authenticate through the wallet creation flow
            // }

            // Set authenticated state
            setIsAuthenticated(true);
          } else {
            // User doesn't have Circle credentials yet - that's okay
            // They'll go through the creation flow when they try to create a wallet
            console.log('User does not have Circle credentials yet');
          }
        } catch (error) {
          console.error('Error fetching Circle credentials:', error);
        }
      }
    };

    fetchAndSetCredentials();
  }, [client, session]);

  // Initialize the SDK client
  useEffect(() => {
    // Instantiate the client in useEffect because it requires access to Window
    if (!client) {
      try {
        // Using the official SDK initialization with minimal parameters
        const webClient = initiateUserControlledWalletsClient({
          apiKey,
        });

        setClient(webClient);
      } catch (error) {
        console.error('Failed to initialize Circle SDK:', error);
      }
    }
  }, [client]);

  return (
    <CircleWebContext.Provider value={{ client, isAuthenticated }}>
      {children}
    </CircleWebContext.Provider>
  );
}

/**
 * Hook to use the Circle Web SDK client
 * Returns the Circle Web SDK client for direct operations
 */
export function useCircleWebSdk() {
  const context = useContext(CircleWebContext);

  if (context === undefined) {
    throw new Error('useCircleWebSdk must be used within a CircleWebProvider');
  }

  return context;
}
