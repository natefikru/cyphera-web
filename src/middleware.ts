import { withMiddlewareAuthRequired } from '@auth0/nextjs-auth0/edge';

/**
 * Middleware to protect API routes and ensure user authentication
 */
export default withMiddlewareAuthRequired();

export const config = {
  matcher: ['/api/private/:path*', '/dashboard/:path*'],
};
