import { initAuth0, ConfigParameters } from '@auth0/nextjs-auth0';

const config: ConfigParameters = {
  session: {
    absoluteDuration: 7 * 24 * 60 * 60, // 7 days
    rolling: true,
    cookie: {
      domain: process.env.AUTH0_COOKIE_DOMAIN || 'localhost',
      path: '/',
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
    },
  },
  auth0Logout: true,
  baseURL: process.env.AUTH0_BASE_URL,
  clientID: process.env.AUTH0_CLIENT_ID!,
  clientSecret: process.env.AUTH0_CLIENT_SECRET!,
  issuerBaseURL: process.env.AUTH0_ISSUER_BASE_URL,
  secret: process.env.AUTH0_SECRET!,
  routes: {
    callback: '/api/auth/callback',
    postLogoutRedirect: '/',
  },
};

export const auth0 = initAuth0(config);
