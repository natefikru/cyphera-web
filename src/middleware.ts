// Export Web3Auth middleware as the main middleware
export { middleware, config } from './middleware-web3auth';

/*
 * MIGRATION NOTE: Switched from Supabase to Web3Auth middleware
 *
 * The Web3Auth middleware handles:
 * - JWT token verification using Web3Auth JWKS
 * - Route protection and redirects
 * - Rate limiting for authentication requests
 * - Account creation for new Web3Auth users
 */
