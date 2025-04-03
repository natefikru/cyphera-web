'use client';

import { createContext, useContext, useEffect, useState } from 'react';
import { W3SSdk } from '@circle-fin/w3s-pw-web-sdk';
import { CircleContext, CircleProviderProps } from '@/types/circle';
import { useSession } from '@/hooks/use-session';

// Get the App ID from environment variables
const appId = process.env.NEXT_PUBLIC_CIRCLE_APP_ID ?? '';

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
  const [client, setClient] = useState<W3SSdk | undefined>(undefined);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const { session } = useSession();

  // Set resources if client is defined
  useEffect(() => {
    if (client) {
      client.setResources({
        fontFamily: {
          name: 'Inter',
          url: 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap',
        },
      });
    }
  }, [client]);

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

            // Set authentication in SDK
            client.setAuthentication({
              userToken: circleUser.token,
              encryptionKey: circleUser.encryptionKey,
            });

            // Set authenticated state
            setIsAuthenticated(true);
            console.log('Circle SDK authentication successful');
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
    // Instantiate W3SSdk in useEffect because it requires access to Window
    if (!client) {
      const webClient = new W3SSdk();
      webClient?.setAppSettings({
        appId,
      });

      // Setup forgot PIN handler
      webClient?.setOnForgotPin(async () => {
        try {
          // Let the Circle SDK handle the PIN restoration flow directly
          // The SDK will automatically show the PIN restoration UI
          console.log('PIN restoration initiated by user');
          // No additional code needed here - the SDK manages the entire flow
        } catch (error) {
          console.error('Failed to restore PIN:', error);
        }
      });

      setClient(webClient);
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
