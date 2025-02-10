import { initAuth0, ConfigParameters } from '@auth0/nextjs-auth0';

// Debug logging for environment variables
console.log('Auth0 Environment Variables:');
console.log('AUTH0_SECRET length:', process.env.AUTH0_SECRET?.length);
console.log('AUTH0_BASE_URL:', process.env.AUTH0_BASE_URL);
console.log('AUTH0_ISSUER_BASE_URL:', process.env.AUTH0_ISSUER_BASE_URL);
console.log('AUTH0_CLIENT_ID:', process.env.AUTH0_CLIENT_ID?.substring(0, 5) + '...');
console.log('AUTH0_CLIENT_SECRET:', process.env.AUTH0_CLIENT_SECRET ? '[REDACTED]' : 'undefined');

const config: ConfigParameters = {
  session: {
    absoluteDuration: 7 * 24 * 60 * 60, // 7 days
    rolling: true,
    cookie: {
      domain: 'cyphera-web.vercel.app', // Specific to your Vercel deployment
      path: '/',
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
    },
  },
  auth0Logout: true,
  clientID: process.env.AUTH0_CLIENT_ID!,
  secret: process.env.AUTH0_SECRET!,
  clientSecret: process.env.AUTH0_CLIENT_SECRET!,
  baseURL: process.env.AUTH0_BASE_URL?.trim(), // Trim to remove any accidental spaces
  issuerBaseURL: process.env.AUTH0_ISSUER_BASE_URL?.trim(),
  routes: {
    callback: '/api/auth/callback',
    postLogoutRedirect: '/',
    login: '/api/auth/login',
  },
  authorizationParams: {
    response_type: 'code',
    scope: 'openid profile email',
  },
};

// Debug logging for final configuration
console.log('Auth0 Configuration:');
console.log('clientID set:', !!config.clientID);
console.log('secret set:', !!config.secret);
console.log('clientSecret set:', !!config.clientSecret);
console.log('baseURL:', config.baseURL);
console.log('issuerBaseURL:', config.issuerBaseURL);

export const auth0 = initAuth0(config);
