import type { UserResponse } from '@/types/user';

/**
 * Web3Auth user type guard
 */
export function isWeb3AuthUser(user: any): user is UserResponse {
  return (
    user &&
    typeof user.id === 'string' &&
    typeof user.email === 'string' &&
    typeof user.email_verified === 'boolean'
  );
}

/**
 * Check if user has required properties for the application
 */
export function isValidUser(user: UserResponse | null): user is UserResponse {
  if (!user) return false;

  return (
    typeof user.id === 'string' && typeof user.email === 'string' && user.email_verified === true
  );
}

/**
 * Convert a user to a required format if it has all necessary fields
 */
export function asRequiredUser(user: UserResponse | null): UserResponse | null {
  if (!user || !isValidUser(user)) {
    return null;
  }

  return user;
}

/**
 * Extract account info into a new object with required fields
 * @param user - The user object to extract from
 * @returns An object with account information
 */
export function getAccountInfo(user: UserResponse | null) {
  if (!user) return null;

  return {
    userId: user.id,
    web3authId: user.web3auth_id,
    email: user.email,
    displayName: user.display_name,
    firstName: user.first_name,
    lastName: user.last_name,
    pictureUrl: user.picture_url,
    emailVerified: user.email_verified,
  };
}
