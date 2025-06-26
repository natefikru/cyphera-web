import { cookies } from 'next/headers';

export interface Web3AuthSession {
  token: string;
  user: {
    id: string;
    email: string;
    name?: string;
    picture?: string;
  };
  expiresAt: number;
}

/**
 * Get the current Web3Auth session
 */
export async function getSession(): Promise<Web3AuthSession | null> {
  const cookieStore = cookies();

  // Get the Web3Auth token from cookies
  const token = cookieStore.get('web3auth_token')?.value;

  if (!token) {
    return null;
  }

  // TODO: Validate and decode the Web3Auth JWT token
  // This is a placeholder until Web3Auth JWT validation is implemented
  try {
    // Decode the JWT payload (this is just a placeholder)
    const payload = JSON.parse(atob(token.split('.')[1]));

    return {
      token,
      user: {
        id: payload.sub || 'web3auth-user',
        email: payload.email || 'user@example.com',
        name: payload.name,
        picture: payload.picture,
      },
      expiresAt: payload.exp * 1000, // Convert to milliseconds
    };
  } catch (error) {
    console.error('Failed to decode Web3Auth token:', error);
    return null;
  }
}

/**
 * Check if the user is authenticated
 */
export async function isAuthenticated(): Promise<boolean> {
  const session = await getSession();

  if (!session) {
    return false;
  }

  // Check if token is expired
  return Date.now() < session.expiresAt;
}
