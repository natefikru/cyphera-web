import { initAuth0, ConfigParameters } from '@auth0/nextjs-auth0';

const debugLog = (message: string, data: any) => {
  // Edge Runtime compatible logging
  if (process.env.NODE_ENV === 'development') {
    console.log(message, data);
  } else {
    // In production, use Response.json() for Edge Runtime logging
    fetch('/api/debug-log', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message, data }),
    }).catch(() => {});
  }
};

// Log environment variables
const envVars = {
  secretLength: process.env.AUTH0_SECRET?.length,
  baseUrl: process.env.AUTH0_BASE_URL,
  issuerUrl: process.env.AUTH0_ISSUER_BASE_URL,
  clientId: process.env.AUTH0_CLIENT_ID?.substring(0, 5) + '...',
  hasClientSecret: !!process.env.AUTH0_CLIENT_SECRET,
  cookieDomain: process.env.AUTH0_COOKIE_DOMAIN,
  nodeEnv: process.env.NODE_ENV,
};

debugLog('Auth0 Environment Variables:', envVars);

const config: ConfigParameters = {
  session: {
    absoluteDuration: 7 * 24 * 60 * 60, // 7 days
    rolling: true,
    name: 'appSession', // Explicit session name
    cookie: {
      domain: process.env.AUTH0_COOKIE_DOMAIN,
      path: '/',
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      transient: false, // Ensure cookies persist
    },
  },
  auth0Logout: true,
  clientID: process.env.AUTH0_CLIENT_ID!,
  secret: process.env.AUTH0_SECRET!,
  clientSecret: process.env.AUTH0_CLIENT_SECRET!,
  baseURL: process.env.AUTH0_BASE_URL?.trim(),
  issuerBaseURL: process.env.AUTH0_ISSUER_BASE_URL?.trim(),
  routes: {
    callback: '/api/auth/callback',
    postLogoutRedirect: '/',
    login: '/api/auth/login',
  },
  authorizationParams: {
    response_type: 'code',
    scope: 'openid profile email offline_access', // Added offline_access for refresh tokens
    audience: process.env.AUTH0_ISSUER_BASE_URL,
  },
};

// Log final configuration
const configDebug = {
  hasClientId: !!config.clientID,
  hasSecret: !!config.secret,
  hasClientSecret: !!config.clientSecret,
  baseURL: config.baseURL,
  issuerBaseURL: config.issuerBaseURL,
  cookieDomain: config.session?.cookie?.domain,
  scope: config.authorizationParams?.scope,
};

debugLog('Auth0 Configuration:', configDebug);

export const auth0 = initAuth0(config);
