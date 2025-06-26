# Web3Auth Migration Plan: Replacing Supabase Authentication

## Executive Summary

This document outlines a comprehensive plan to migrate from Supabase Authentication to Web3Auth in the Cyphera Web platform. The migration will preserve the existing authentication flow while replacing the underlying authentication mechanism with Web3-based authentication.

## Current Architecture Analysis

### Supabase Authentication Components

#### 1. **Authentication Flow**

- **Entry Point**: `/` (Root page with login/signup)
- **Email Verification**: `/verify-email`
- **Onboarding**: `/onboarding` (company registration)
- **Protected Routes**: `/dashboard`, `/products`, `/customers`, etc.

#### 2. **Key Authentication Files**

```
src/lib/supabase/
├── client.ts           # Browser client configuration
├── server.ts           # Server-side client configuration
├── middleware.ts       # Middleware client configuration

src/lib/auth/
├── session.ts          # Session management utilities
├── require-auth.ts     # Server-side auth requirement
├── user-guards.ts      # User type guards
├── errors.ts          # Auth error handling

src/components/auth/
├── auth-form.tsx       # Email/password form
├── login-button.tsx    # OAuth (Google) login
├── company-registration-form.tsx  # Onboarding form

src/app/auth/
├── callback/route.ts   # OAuth callback handler
├── api/auth/logout/route.ts  # Logout endpoint
```

#### 3. **Current Authentication States**

- `email_verified`: Boolean flag for email verification
- `finished_onboarding`: Boolean flag for completion of onboarding
- `account_id`: Backend account identifier
- `workspace_id`: Workspace identifier
- `user_id`: Backend user identifier

#### 4. **Middleware Logic**

- Route protection based on authentication status
- Automatic redirects based on verification/onboarding status
- Rate limiting for authentication requests
- Session validation and user data retrieval

## Web3Auth Architecture Analysis

### Web3Auth Components

#### 1. **Core Dependencies**

```json
{
  "@web3auth/modal": "^10.0.4",
  "@tanstack/react-query": "^5.37.1",
  "wagmi": "^2.14.16"
}
```

#### 2. **Provider Structure**

- **Web3AuthProvider**: Main authentication provider
- **WagmiProvider**: Blockchain interaction provider
- **QueryClientProvider**: State management for async operations

#### 3. **Essential Web3Auth React Hooks**

Based on the [Web3Auth React hooks documentation](https://web3auth.io/docs/sdk/web/react/hooks/), we need these specific hooks:

**Core Authentication Hooks:**

- `useWeb3Auth()`: Core hook for Web3Auth initialization and state management
- `useWeb3AuthConnect()`: Connection management with two methods:
  - `connect()`: Opens Web3Auth modal for user choice
  - `connectTo(connector, params)`: Direct connection for custom UI
- `useWeb3AuthDisconnect()`: Disconnection management
- `useWeb3AuthUser()`: User information retrieval and MFA status

**Backend Integration Hooks:**

- `useIdentityToken()`: JWT token retrieval for backend authentication
- `useSwitchChain()`: Network switching capabilities

**Wagmi Integration:**

- `useAccount()`: Smart Account address and connection status
- Standard Wagmi hooks work seamlessly with Web3Auth Smart Accounts

#### 4. **Web3Auth Smart Account Features**

- **ERC-4337 Compatible**: Smart Contract Wallets with enhanced functionality
- **Gas Abstraction**: Sponsor user transactions or allow ERC-20 token payments
- **Batch Transactions**: Execute multiple operations in a single transaction
- **Automated Transactions**: Enable automated actions (e.g., conditional swaps)
- **Custom Spending Limits**: Set tailored spending limits for users
- **Account Recovery**: Social recovery and advanced security features
- **Programmable Logic**: Custom smart contract functionality

#### 5. **Configuration Requirements**

- Client ID from Web3Auth Dashboard
- Network configuration (SAPPHIRE_DEVNET)
- SSR support configuration
- Blockchain network settings

## Migration Strategy

### Phase 1: Infrastructure Setup

#### 1.1 Environment Variables

**Add to `.env`:**

```env
# Web3Auth Configuration
WEB3AUTH_CLIENT_ID=BHgArYmWwSeq21czpcarYh0EVq2WWOzflX-NTK-tY1-1pauPzHKRRLgpABkmYiIV_og9jAvoIxQ8L3Smrwe04Lw
WEB3AUTH_NETWORK=sapphire_devnet
WEB3AUTH_VERIFIER_NAME=cyphera-web3auth-verifier

# Smart Account Configuration
WEB3AUTH_SMART_ACCOUNT_TYPE=metamask

# Bundler URLs for supported networks
WEB3AUTH_BUNDLER_URL_ETHEREUM=https://api.pimlico.io/v2/1/rpc?apikey=YOUR_PIMLICO_API_KEY
WEB3AUTH_BUNDLER_URL_SEPOLIA=https://api.pimlico.io/v2/11155111/rpc?apikey=YOUR_PIMLICO_API_KEY
WEB3AUTH_BUNDLER_URL_POLYGON=https://api.pimlico.io/v2/137/rpc?apikey=YOUR_PIMLICO_API_KEY
WEB3AUTH_BUNDLER_URL_POLYGON_AMOY=https://api.pimlico.io/v2/80002/rpc?apikey=YOUR_PIMLICO_API_KEY
WEB3AUTH_BUNDLER_URL_BASE=https://api.pimlico.io/v2/8453/rpc?apikey=YOUR_PIMLICO_API_KEY
WEB3AUTH_BUNDLER_URL_BASE_SEPOLIA=https://api.pimlico.io/v2/84532/rpc?apikey=YOUR_PIMLICO_API_KEY
WEB3AUTH_BUNDLER_URL_ARBITRUM=https://api.pimlico.io/v2/42161/rpc?apikey=YOUR_PIMLICO_API_KEY
WEB3AUTH_BUNDLER_URL_ARBITRUM_SEPOLIA=https://api.pimlico.io/v2/421614/rpc?apikey=YOUR_PIMLICO_API_KEY

# Paymaster URLs for sponsored transactions
WEB3AUTH_PAYMASTER_URL_ETHEREUM=https://api.pimlico.io/v2/1/rpc?apikey=YOUR_PIMLICO_API_KEY
WEB3AUTH_PAYMASTER_URL_SEPOLIA=https://api.pimlico.io/v2/11155111/rpc?apikey=YOUR_PIMLICO_API_KEY
WEB3AUTH_PAYMASTER_URL_POLYGON=https://api.pimlico.io/v2/137/rpc?apikey=YOUR_PIMLICO_API_KEY
WEB3AUTH_PAYMASTER_URL_POLYGON_AMOY=https://api.pimlico.io/v2/80002/rpc?apikey=YOUR_PIMLICO_API_KEY
WEB3AUTH_PAYMASTER_URL_BASE=https://api.pimlico.io/v2/8453/rpc?apikey=YOUR_PIMLICO_API_KEY
WEB3AUTH_PAYMASTER_URL_BASE_SEPOLIA=https://api.pimlico.io/v2/84532/rpc?apikey=YOUR_PIMLICO_API_KEY
WEB3AUTH_PAYMASTER_URL_ARBITRUM=https://api.pimlico.io/v2/42161/rpc?apikey=YOUR_PIMLICO_API_KEY
WEB3AUTH_PAYMASTER_URL_ARBITRUM_SEPOLIA=https://api.pimlico.io/v2/421614/rpc?apikey=YOUR_PIMLICO_API_KEY

# Custom Authentication Connection IDs (to be configured in Web3Auth Dashboard)
WEB3AUTH_GOOGLE_CONNECTION_ID=w3a-google-cyphera
WEB3AUTH_DISCORD_CONNECTION_ID=w3a-discord-cyphera
WEB3AUTH_TWITTER_CONNECTION_ID=w3a-twitter-cyphera
WEB3AUTH_FACEBOOK_CONNECTION_ID=w3a-facebook-cyphera
WEB3AUTH_GITHUB_CONNECTION_ID=w3a-github-cyphera
WEB3AUTH_EMAIL_CONNECTION_ID=w3a-email-cyphera
WEB3AUTH_SMS_CONNECTION_ID=w3a-sms-cyphera
WEB3AUTH_AUTH0_CONNECTION_ID=w3a-auth0-cyphera
WEB3AUTH_FIREBASE_CONNECTION_ID=w3a-firebase-cyphera
```

#### 1.2 Package Dependencies

**Add dependencies (using Yarn):**

```bash
yarn add @web3auth/modal @web3auth/modal/react @web3auth/modal/react/wagmi wagmi @tanstack/react-query viem
```

**Package.json additions:**

```json
{
  "@web3auth/modal": "^10.0.4",
  "@web3auth/modal/react": "^10.0.4",
  "@web3auth/modal/react/wagmi": "^10.0.4",
  "wagmi": "^2.14.16",
  "@tanstack/react-query": "^5.37.1",
  "viem": "^2.21.19"
}
```

**Remove dependencies:**

```json
{
  "@supabase/auth-helpers-nextjs": "^0.10.0",
  "@supabase/ssr": "^0.5.2",
  "@supabase/supabase-js": "^2.48.1"
}
```

### Phase 2: Core Authentication Replacement

#### 2.1 Web3Auth Smart Account Configuration

**Create: `src/lib/web3auth/config.ts`**

```typescript
import { Web3AuthContextConfig, WEB3AUTH_NETWORK } from '@web3auth/modal';

export const web3AuthConfig: Web3AuthContextConfig = {
  web3AuthOptions: {
    clientId: process.env.NEXT_PUBLIC_WEB3AUTH_CLIENT_ID!,
    web3AuthNetwork: WEB3AUTH_NETWORK.SAPPHIRE_DEVNET,
    ssr: true,
    // Custom Authentication Modal Configuration
    modalConfig: {
      connectors: {
        [WALLET_CONNECTORS.AUTH]: {
          label: 'Social & Email Login',
          loginMethods: {
            google: {
              name: 'Google',
              authConnectionId: process.env.NEXT_PUBLIC_WEB3AUTH_GOOGLE_CONNECTION_ID!,
              showOnModal: true,
            },
            discord: {
              name: 'Discord',
              authConnectionId: process.env.NEXT_PUBLIC_WEB3AUTH_DISCORD_CONNECTION_ID!,
              showOnModal: true,
            },
            twitter: {
              name: 'Twitter',
              authConnectionId: process.env.NEXT_PUBLIC_WEB3AUTH_TWITTER_CONNECTION_ID!,
              showOnModal: true,
            },
            facebook: {
              name: 'Facebook',
              authConnectionId: process.env.NEXT_PUBLIC_WEB3AUTH_FACEBOOK_CONNECTION_ID!,
              showOnModal: true,
            },
            github: {
              name: 'GitHub',
              authConnectionId: process.env.NEXT_PUBLIC_WEB3AUTH_GITHUB_CONNECTION_ID!,
              showOnModal: true,
            },
            email_passwordless: {
              name: 'Email',
              authConnectionId: process.env.NEXT_PUBLIC_WEB3AUTH_EMAIL_CONNECTION_ID!,
              showOnModal: true,
            },
            sms_passwordless: {
              name: 'SMS',
              authConnectionId: process.env.NEXT_PUBLIC_WEB3AUTH_SMS_CONNECTION_ID!,
              showOnModal: true,
            },
          },
          showOnModal: true,
        },
      },
    },
    // Smart Account Configuration with Multi-Chain Support
    accountAbstractionConfig: {
      smartAccountType: 'metamask',
      chains: [
        {
          chainId: '0x1', // Ethereum Mainnet
          bundlerConfig: {
            url: process.env.NEXT_PUBLIC_WEB3AUTH_BUNDLER_URL_ETHEREUM!,
            paymasterContext: {
              sponsorshipPolicyId: 'sp_cyphera_ethereum_policy',
            },
          },
        },
        {
          chainId: '0xaa36a7', // Ethereum Sepolia
          bundlerConfig: {
            url: process.env.NEXT_PUBLIC_WEB3AUTH_BUNDLER_URL_SEPOLIA!,
            paymasterContext: {
              sponsorshipPolicyId: 'sp_cyphera_sepolia_policy',
            },
          },
        },
        {
          chainId: '0x89', // Polygon Mainnet
          bundlerConfig: {
            url: process.env.NEXT_PUBLIC_WEB3AUTH_BUNDLER_URL_POLYGON!,
            paymasterContext: {
              sponsorshipPolicyId: 'sp_cyphera_polygon_policy',
            },
          },
        },
        {
          chainId: '0x13882', // Polygon Amoy Testnet
          bundlerConfig: {
            url: process.env.NEXT_PUBLIC_WEB3AUTH_BUNDLER_URL_POLYGON_AMOY!,
            paymasterContext: {
              sponsorshipPolicyId: 'sp_cyphera_amoy_policy',
            },
          },
        },
        {
          chainId: '0x2105', // Base Mainnet
          bundlerConfig: {
            url: process.env.NEXT_PUBLIC_WEB3AUTH_BUNDLER_URL_BASE!,
            paymasterContext: {
              sponsorshipPolicyId: 'sp_cyphera_base_policy',
            },
          },
        },
        {
          chainId: '0x14a34', // Base Sepolia
          bundlerConfig: {
            url: process.env.NEXT_PUBLIC_WEB3AUTH_BUNDLER_URL_BASE_SEPOLIA!,
            paymasterContext: {
              sponsorshipPolicyId: 'sp_cyphera_base_sepolia_policy',
            },
          },
        },
        {
          chainId: '0xa4b1', // Arbitrum One
          bundlerConfig: {
            url: process.env.NEXT_PUBLIC_WEB3AUTH_BUNDLER_URL_ARBITRUM!,
            paymasterContext: {
              sponsorshipPolicyId: 'sp_cyphera_arbitrum_policy',
            },
          },
        },
        {
          chainId: '0x66eee', // Arbitrum Sepolia
          bundlerConfig: {
            url: process.env.NEXT_PUBLIC_WEB3AUTH_BUNDLER_URL_ARBITRUM_SEPOLIA!,
            paymasterContext: {
              sponsorshipPolicyId: 'sp_cyphera_arbitrum_sepolia_policy',
            },
          },
        },
      ],
    },
  },
};
```

#### 2.2 Provider Setup

**Update: `src/app/layout.tsx`**
Replace Supabase providers with Web3Auth providers using the official Web3Auth Wagmi integration:

```typescript
import { Web3AuthProvider } from '@web3auth/modal/react';
import { WagmiProvider } from '@web3auth/modal/react/wagmi';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { web3AuthConfig } from '@/lib/web3auth/config';

const queryClient = new QueryClient();

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className={inter.className}>
        <Web3AuthProvider config={web3AuthConfig}>
          <QueryClientProvider client={queryClient}>
            <WagmiProvider>
              <ThemeProvider
                attribute="class"
                defaultTheme="system"
                enableSystem
                disableTransitionOnChange
              >
                <Toaster />
                {children}
              </ThemeProvider>
            </WagmiProvider>
          </QueryClientProvider>
        </Web3AuthProvider>
      </body>
    </html>
  );
}
```

**Note**: The Web3Auth implementation of `WagmiProvider` is a custom wrapper that integrates with the Web3Auth Modal SDK. External connectors are not supported, but Web3Auth provides a comprehensive suite of connectors for external wallets.

#### 2.3 Essential Hook Implementations

**Create: `src/lib/web3auth/hooks.ts`**
Based on the [Web3Auth React hooks documentation](https://web3auth.io/docs/sdk/web/react/hooks/), implement these essential hooks:

```typescript
import {
  useWeb3Auth,
  useWeb3AuthConnect,
  useWeb3AuthDisconnect,
  useWeb3AuthUser,
  useIdentityToken,
} from '@web3auth/modal/react';
import { useAccount } from 'wagmi';
import { WALLET_CONNECTORS, AUTH_CONNECTION } from '@web3auth/modal';

// Main authentication hook combining all Web3Auth functionality
export const useWeb3AuthIntegration = () => {
  const { web3auth, isConnected: web3AuthConnected } = useWeb3Auth();
  const { connect, connectTo, loading: connectLoading, error: connectError } = useWeb3AuthConnect();
  const { disconnect, loading: disconnectLoading } = useWeb3AuthDisconnect();
  const { userInfo, loading: userLoading, isMFAEnabled } = useWeb3AuthUser();
  const { getIdentityToken, token: identityToken, loading: tokenLoading } = useIdentityToken();
  const { address: smartAccountAddress, isConnected: wagmiConnected } = useAccount();

  // Combined connection status
  const isFullyConnected = web3AuthConnected && wagmiConnected;

  // Login with Web3Auth modal (default experience)
  const loginWithModal = async () => {
    try {
      await connect();
    } catch (error) {
      console.error('Web3Auth modal login failed:', error);
      throw error;
    }
  };

  // Login with specific provider (custom UI)
  const loginWithProvider = async (
    provider: 'GOOGLE' | 'FACEBOOK' | 'TWITTER' | 'DISCORD' | 'GITHUB'
  ) => {
    try {
      const connectionMap = {
        GOOGLE: {
          authConnection: AUTH_CONNECTION.GOOGLE,
          authConnectionId: process.env.NEXT_PUBLIC_WEB3AUTH_GOOGLE_CONNECTION_ID!,
        },
        FACEBOOK: {
          authConnection: AUTH_CONNECTION.FACEBOOK,
          authConnectionId: process.env.NEXT_PUBLIC_WEB3AUTH_FACEBOOK_CONNECTION_ID!,
        },
        TWITTER: {
          authConnection: AUTH_CONNECTION.TWITTER,
          authConnectionId: process.env.NEXT_PUBLIC_WEB3AUTH_TWITTER_CONNECTION_ID!,
        },
        DISCORD: {
          authConnection: AUTH_CONNECTION.DISCORD,
          authConnectionId: process.env.NEXT_PUBLIC_WEB3AUTH_DISCORD_CONNECTION_ID!,
        },
        GITHUB: {
          authConnection: AUTH_CONNECTION.GITHUB,
          authConnectionId: process.env.NEXT_PUBLIC_WEB3AUTH_GITHUB_CONNECTION_ID!,
        },
      };

      await connectTo(WALLET_CONNECTORS.AUTH, connectionMap[provider]);
    } catch (error) {
      console.error(`Web3Auth ${provider} login failed:`, error);
      throw error;
    }
  };

  // Login with email (passwordless)
  const loginWithEmail = async (email: string) => {
    try {
      await connectTo(WALLET_CONNECTORS.AUTH, {
        authConnection: AUTH_CONNECTION.EMAIL_PASSWORDLESS,
        authConnectionId: process.env.NEXT_PUBLIC_WEB3AUTH_EMAIL_CONNECTION_ID!,
        extraLoginOptions: {
          login_hint: email,
        },
      });
    } catch (error) {
      console.error('Web3Auth email login failed:', error);
      throw error;
    }
  };

  // Login with SMS (passwordless)
  const loginWithSMS = async (phoneNumber: string) => {
    try {
      await connectTo(WALLET_CONNECTORS.AUTH, {
        authConnection: AUTH_CONNECTION.SMS_PASSWORDLESS,
        authConnectionId: process.env.NEXT_PUBLIC_WEB3AUTH_SMS_CONNECTION_ID!,
        extraLoginOptions: {
          login_hint: phoneNumber,
        },
      });
    } catch (error) {
      console.error('Web3Auth SMS login failed:', error);
      throw error;
    }
  };

  // Login with JWT token (for custom authentication)
  const loginWithJWT = async (idToken: string, authConnectionId: string) => {
    try {
      await connectTo(WALLET_CONNECTORS.AUTH, {
        authConnection: AUTH_CONNECTION.CUSTOM,
        authConnectionId,
        idToken,
        extraLoginOptions: {
          isUserIdCaseSensitive: false,
        },
      });
    } catch (error) {
      console.error('Web3Auth JWT login failed:', error);
      throw error;
    }
  };

  // Get JWT token for backend authentication
  const getAuthToken = async () => {
    try {
      return await getIdentityToken();
    } catch (error) {
      console.error('Failed to get identity token:', error);
      throw error;
    }
  };

  // Logout function
  const logout = async () => {
    try {
      await disconnect();
    } catch (error) {
      console.error('Web3Auth logout failed:', error);
      throw error;
    }
  };

  return {
    // Connection state
    isConnected: isFullyConnected,
    isLoading: connectLoading || disconnectLoading || userLoading || tokenLoading,

    // User data
    userInfo,
    smartAccountAddress,
    isMFAEnabled,

    // Authentication methods
    loginWithModal,
    loginWithProvider,
    loginWithEmail,
    loginWithSMS,
    loginWithJWT,
    logout,
    getAuthToken,

    // Tokens and providers
    identityToken,
    web3authProvider: web3auth?.provider,

    // Error states
    error: connectError,
  };
};

// Simplified hook for components that only need connection status
export const useWeb3AuthStatus = () => {
  const { isConnected, isLoading, userInfo, smartAccountAddress } = useWeb3AuthIntegration();

  return {
    isConnected,
    isLoading,
    userInfo,
    smartAccountAddress,
  };
};
```

### Phase 3: Authentication Flow Migration

#### 3.1 Login/Signup Flow

**Update: `src/app/page.tsx`**
Replace the current Supabase authentication with Web3Auth integration:

```typescript
// src/components/auth/web3auth-login.tsx
import { useWeb3AuthIntegration } from "@/lib/web3auth/hooks";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function Web3AuthLogin() {
  const {
    loginWithModal,
    loginWithProvider,
    loginWithEmail,
    loginWithSMS,
    isLoading,
    isConnected,
    error
  } = useWeb3AuthIntegration();

  const [email, setEmail] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [showEmailLogin, setShowEmailLogin] = useState(false);
  const [showSMSLogin, setShowSMSLogin] = useState(false);

  if (isConnected) {
    return <div>Already connected! Redirecting...</div>;
  }

  const handleEmailLogin = async () => {
    if (email) {
      await loginWithEmail(email);
    }
  };

  const handleSMSLogin = async () => {
    if (phoneNumber) {
      await loginWithSMS(phoneNumber);
    }
  };

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle>Connect Your Wallet</CardTitle>
        <p className="text-sm text-muted-foreground">
          Choose your preferred authentication method
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Default Web3Auth Modal */}
        <Button
          onClick={loginWithModal}
          disabled={isLoading}
          className="w-full"
        >
          {isLoading ? "Connecting..." : "Connect with Web3Auth Modal"}
        </Button>

        <div className="relative">
          <div className="absolute inset-0 flex items-center">
            <span className="w-full border-t" />
          </div>
          <div className="relative flex justify-center text-xs uppercase">
            <span className="bg-background px-2 text-muted-foreground">
              Or continue with
            </span>
          </div>
        </div>

        {/* Social Login Options */}
        <div className="grid grid-cols-2 gap-2">
          <Button
            onClick={() => loginWithProvider('GOOGLE')}
            disabled={isLoading}
            variant="outline"
            size="sm"
          >
            Google
          </Button>
          <Button
            onClick={() => loginWithProvider('DISCORD')}
            disabled={isLoading}
            variant="outline"
            size="sm"
          >
            Discord
          </Button>
          <Button
            onClick={() => loginWithProvider('TWITTER')}
            disabled={isLoading}
            variant="outline"
            size="sm"
          >
            Twitter
          </Button>
          <Button
            onClick={() => loginWithProvider('FACEBOOK')}
            disabled={isLoading}
            variant="outline"
            size="sm"
          >
            Facebook
          </Button>
          <Button
            onClick={() => loginWithProvider('GITHUB')}
            disabled={isLoading}
            variant="outline"
            size="sm"
          >
            GitHub
          </Button>
        </div>

        {/* Email Login */}
        <div className="space-y-2">
          <Button
            onClick={() => setShowEmailLogin(!showEmailLogin)}
            variant="outline"
            className="w-full"
          >
            Login with Email
          </Button>
          {showEmailLogin && (
            <div className="flex gap-2">
              <input
                type="email"
                placeholder="Enter your email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="flex-1 px-3 py-2 border rounded-md"
              />
              <Button onClick={handleEmailLogin} disabled={!email || isLoading}>
                Send Link
              </Button>
            </div>
          )}
        </div>

        {/* SMS Login */}
        <div className="space-y-2">
          <Button
            onClick={() => setShowSMSLogin(!showSMSLogin)}
            variant="outline"
            className="w-full"
          >
            Login with SMS
          </Button>
          {showSMSLogin && (
            <div className="flex gap-2">
              <input
                type="tel"
                placeholder="Enter your phone number"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                className="flex-1 px-3 py-2 border rounded-md"
              />
              <Button onClick={handleSMSLogin} disabled={!phoneNumber || isLoading}>
                Send Code
              </Button>
            </div>
          )}
        </div>

        {error && (
          <div className="text-red-500 text-sm text-center">
            {error.message || "Authentication failed"}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
```

#### 3.2 JWT Session Management

**Create: `src/lib/web3auth/session.ts`**

```typescript
import { getIdentityToken } from '@web3auth/modal/react';

export interface Web3AuthSession {
  identityToken: string;
  userInfo: any;
  smartAccountAddress: string;
  isAuthenticated: boolean;
  expiresAt: number;
}

// Get current session from Web3Auth
export async function getWeb3AuthSession(): Promise<Web3AuthSession | null> {
  try {
    const identityToken = await getIdentityToken();
    const userInfo = await getUserInfo(); // From Web3Auth
    const smartAccountAddress = await getSmartAccountAddress(); // From Wagmi

    if (!identityToken || !userInfo || !smartAccountAddress) {
      return null;
    }

    // Decode JWT to get expiration
    const payload = JSON.parse(atob(identityToken.split('.')[1]));

    return {
      identityToken,
      userInfo,
      smartAccountAddress,
      isAuthenticated: true,
      expiresAt: payload.exp * 1000, // Convert to milliseconds
    };
  } catch (error) {
    console.error('Failed to get Web3Auth session:', error);
    return null;
  }
}

// Validate session is still valid
export function isSessionValid(session: Web3AuthSession | null): boolean {
  if (!session) return false;
  return Date.now() < session.expiresAt;
}

// Get user data from session for backend calls
export function getSessionUserData(session: Web3AuthSession) {
  return {
    email: session.userInfo.email,
    name: session.userInfo.name,
    picture: session.userInfo.profileImage,
    smartAccountAddress: session.smartAccountAddress,
    verifierId: session.userInfo.verifierId,
    typeOfLogin: session.userInfo.typeOfLogin,
  };
}
```

#### 3.3 Middleware Updates

**Update: `src/middleware.ts`**
Replace Supabase session validation with Web3Auth JWT validation:

```typescript
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { jwtVerify } from 'jose';

// Web3Auth JWT validation
async function validateWeb3AuthToken(token: string): Promise<boolean> {
  try {
    // Web3Auth uses RS256 algorithm
    const secret = new TextEncoder().encode(process.env.WEB3AUTH_JWT_SECRET);

    await jwtVerify(token, secret, {
      issuer: `https://api.web3auth.io/`,
      audience: process.env.NEXT_PUBLIC_WEB3AUTH_CLIENT_ID,
    });

    return true;
  } catch (error) {
    console.error('JWT validation failed:', error);
    return false;
  }
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Get Web3Auth token from cookies or headers
  const authToken =
    request.cookies.get('web3auth_token')?.value ||
    request.headers.get('authorization')?.replace('Bearer ', '');

  const isAuthenticated = authToken ? await validateWeb3AuthToken(authToken) : false;

  // Public routes that don't require authentication
  const publicRoutes = ['/public', '/api/public'];
  const isPublicRoute = publicRoutes.some((route) => pathname.startsWith(route));

  if (isPublicRoute) {
    return NextResponse.next();
  }

  // Authentication required routes
  const protectedRoutes = [
    '/dashboard',
    '/products',
    '/customers',
    '/settings',
    '/subscriptions',
    '/wallets',
    '/transactions',
  ];
  const isProtectedRoute = protectedRoutes.some((route) => pathname.startsWith(route));

  if (isProtectedRoute && !isAuthenticated) {
    return NextResponse.redirect(new URL('/', request.url));
  }

  // Handle onboarding flow
  if (pathname === '/onboarding' && !isAuthenticated) {
    return NextResponse.redirect(new URL('/', request.url));
  }

  // If authenticated but accessing root, redirect to dashboard
  if (pathname === '/' && isAuthenticated) {
    return NextResponse.redirect(new URL('/dashboard', request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)'],
};
```

### Phase 4: Backend Integration & Wallet Creation

#### 4.1 Backend API Integration

**Update: `src/lib/cyphera-api/api-instance.ts`**
Replace Supabase session token with Web3Auth JWT:

```typescript
import axios from 'axios';
import { getWeb3AuthSession } from '@/lib/web3auth/session';

const createApiInstance = () => {
  const instance = axios.create({
    baseURL: process.env.NEXT_PUBLIC_CYPHERA_API_URL,
    timeout: 30000,
  });

  // Request interceptor to add Web3Auth JWT token
  instance.interceptors.request.use(
    async (config) => {
      try {
        const session = await getWeb3AuthSession();
        if (session?.identityToken) {
          config.headers.Authorization = `Bearer ${session.identityToken}`;
        }
      } catch (error) {
        console.error('Failed to get auth token:', error);
      }
      return config;
    },
    (error) => Promise.reject(error)
  );

  // Response interceptor for handling auth errors
  instance.interceptors.response.use(
    (response) => response,
    async (error) => {
      if (error.response?.status === 401) {
        // Handle token expiration
        console.error('Authentication failed, redirecting to login');
        window.location.href = '/';
      }
      return Promise.reject(error);
    }
  );

  return instance;
};

export const apiInstance = createApiInstance();
```

#### 4.2 Smart Account Creation Flow

**Create: `src/lib/web3auth/smart-account-integration.ts`**

```typescript
import { useWeb3AuthIntegration } from './hooks';
import { apiInstance } from '@/lib/cyphera-api/api-instance';

export interface SmartAccountCreationData {
  smartAccountAddress: string;
  userInfo: any;
  networkId: string;
  walletType: 'smart_account';
  metadata: {
    isSmartAccount: true;
    supportedFeatures: string[];
    web3AuthProvider: string;
    accountAbstractionVersion: string;
  };
}

// Hook for Smart Account creation after Web3Auth authentication
export const useSmartAccountCreation = () => {
  const { userInfo, smartAccountAddress, isConnected } = useWeb3AuthIntegration();

  const createSmartAccountInBackend = async (): Promise<void> => {
    if (!isConnected || !smartAccountAddress || !userInfo) {
      throw new Error('Web3Auth not connected or missing required data');
    }

    try {
      const smartAccountData: SmartAccountCreationData = {
        smartAccountAddress,
        userInfo,
        networkId: 'ethereum', // Default network, can be changed
        walletType: 'smart_account',
        metadata: {
          isSmartAccount: true,
          supportedFeatures: [
            'gasless_transactions',
            'batch_transactions',
            'erc20_gas_payments',
            'social_recovery',
            'spending_limits',
            'automated_transactions',
          ],
          web3AuthProvider: userInfo.typeOfLogin,
          accountAbstractionVersion: 'v2.0.0',
        },
      };

      // Create wallet in backend
      const response = await apiInstance.post('/wallets', smartAccountData);

      if (response.status === 201) {
        console.log('Smart Account created successfully:', response.data);

        // Update user profile with wallet information
        await updateUserProfileWithWallet(response.data.walletId);
      }
    } catch (error) {
      console.error('Failed to create Smart Account in backend:', error);
      throw error;
    }
  };

  const updateUserProfileWithWallet = async (walletId: string): Promise<void> => {
    try {
      await apiInstance.patch('/users/profile', {
        primaryWalletId: walletId,
        walletType: 'smart_account',
        hasCompletedWalletSetup: true,
      });
    } catch (error) {
      console.error('Failed to update user profile with wallet:', error);
      throw error;
    }
  };

  return {
    createSmartAccountInBackend,
    isReady: isConnected && !!smartAccountAddress && !!userInfo,
  };
};
```

#### 4.3 User Creation Flow

**Update: `src/services/cyphera-api/users.ts`**
Replace Supabase user creation with Web3Auth user creation:

```typescript
import { apiInstance } from '@/lib/cyphera-api/api-instance';
import { SmartAccountCreationData } from '@/lib/web3auth/smart-account-integration';

export interface Web3AuthUserCreationData {
  email: string;
  name: string;
  profileImage?: string;
  smartAccountAddress: string;
  verifierId: string;
  typeOfLogin: string;
  authProvider: string;
  metadata: {
    web3AuthVerifier: string;
    isEmailVerified: boolean;
    mfaEnabled: boolean;
  };
}

export const createWeb3AuthUser = async (userData: Web3AuthUserCreationData) => {
  try {
    const response = await apiInstance.post('/users', {
      ...userData,
      authType: 'web3auth',
      status: 'active', // Web3Auth users are automatically verified
    });

    return response.data;
  } catch (error) {
    console.error('Failed to create Web3Auth user:', error);
    throw error;
  }
};

export const getOrCreateWeb3AuthUser = async (
  userInfo: any,
  smartAccountAddress: string
): Promise<any> => {
  try {
    // Try to get existing user by verifier ID
    const existingUserResponse = await apiInstance.get(`/users/by-verifier/${userInfo.verifierId}`);

    if (existingUserResponse.data) {
      return existingUserResponse.data;
    }
  } catch (error) {
    // User doesn't exist, create new one
    if (error.response?.status === 404) {
      const newUserData: Web3AuthUserCreationData = {
        email: userInfo.email,
        name: userInfo.name || userInfo.email.split('@')[0],
        profileImage: userInfo.profileImage,
        smartAccountAddress,
        verifierId: userInfo.verifierId,
        typeOfLogin: userInfo.typeOfLogin,
        authProvider: 'web3auth',
        metadata: {
          web3AuthVerifier: userInfo.verifier,
          isEmailVerified: true, // Web3Auth handles email verification
          mfaEnabled: userInfo.isMfaEnabled || false,
        },
      };

      return await createWeb3AuthUser(newUserData);
    }

    throw error;
  }
};
```

### Phase 5: Component Updates and UI Integration

#### 5.1 Authentication Component Replacements

**Update: `src/components/auth/auth-form.tsx`**
Replace the entire Supabase authentication form with Web3Auth integration:

```typescript
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useWeb3AuthIntegration } from '@/lib/web3auth/hooks';
import { useSmartAccountCreation } from '@/lib/web3auth/smart-account-integration';
import { getOrCreateWeb3AuthUser } from '@/services/cyphera-api/users';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Separator } from '@/components/ui/separator';

export function AuthForm() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [showEmailForm, setShowEmailForm] = useState(false);
  const [showSMSForm, setShowSMSForm] = useState(false);
  const [isCreatingAccount, setIsCreatingAccount] = useState(false);

  const {
    loginWithModal,
    loginWithProvider,
    loginWithEmail,
    loginWithSMS,
    userInfo,
    smartAccountAddress,
    isConnected,
    isLoading,
    error
  } = useWeb3AuthIntegration();

  const { createSmartAccountInBackend } = useSmartAccountCreation();

  // Handle post-authentication flow
  const handlePostAuthentication = async () => {
    if (!isConnected || !userInfo || !smartAccountAddress) return;

    try {
      setIsCreatingAccount(true);

      // Create or get user in backend
      const user = await getOrCreateWeb3AuthUser(userInfo, smartAccountAddress);

      // Create Smart Account wallet in backend
      await createSmartAccountInBackend();

      // Redirect based on onboarding status
      if (user.finished_onboarding) {
        router.push('/dashboard');
      } else {
        router.push('/onboarding');
      }
    } catch (error) {
      console.error('Post-authentication setup failed:', error);
    } finally {
      setIsCreatingAccount(false);
    }
  };

  // Auto-trigger post-authentication when connected
  React.useEffect(() => {
    if (isConnected && userInfo && smartAccountAddress && !isCreatingAccount) {
      handlePostAuthentication();
    }
  }, [isConnected, userInfo, smartAccountAddress, isCreatingAccount]);

  const handleEmailLogin = async () => {
    if (email) {
      await loginWithEmail(email);
    }
  };

  const handleSMSLogin = async () => {
    if (phoneNumber) {
      await loginWithSMS(phoneNumber);
    }
  };

  if (isConnected && isCreatingAccount) {
    return (
      <Card className="w-full max-w-md">
        <CardContent className="flex flex-col items-center justify-center p-6">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          <p className="mt-4 text-sm text-muted-foreground">Setting up your account...</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle>Welcome to Cyphera</CardTitle>
        <p className="text-sm text-muted-foreground">
          Connect your wallet to get started with Web3 payments
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Primary Web3Auth Modal Button */}
        <Button
          onClick={loginWithModal}
          disabled={isLoading}
          className="w-full h-12"
          size="lg"
        >
          {isLoading ? "Connecting..." : "Connect Wallet"}
        </Button>

        <div className="relative">
          <div className="absolute inset-0 flex items-center">
            <Separator className="w-full" />
          </div>
          <div className="relative flex justify-center text-xs uppercase">
            <span className="bg-background px-2 text-muted-foreground">
              Or choose your method
            </span>
          </div>
        </div>

        {/* Social Login Grid */}
        <div className="grid grid-cols-2 gap-3">
          <Button
            onClick={() => loginWithProvider('GOOGLE')}
            disabled={isLoading}
            variant="outline"
            className="h-10"
          >
            <svg className="w-4 h-4 mr-2" viewBox="0 0 24 24">
              {/* Google icon SVG */}
            </svg>
            Google
          </Button>
          <Button
            onClick={() => loginWithProvider('DISCORD')}
            disabled={isLoading}
            variant="outline"
            className="h-10"
          >
            <svg className="w-4 h-4 mr-2" viewBox="0 0 24 24">
              {/* Discord icon SVG */}
            </svg>
            Discord
          </Button>
          <Button
            onClick={() => loginWithProvider('TWITTER')}
            disabled={isLoading}
            variant="outline"
            className="h-10"
          >
            <svg className="w-4 h-4 mr-2" viewBox="0 0 24 24">
              {/* Twitter icon SVG */}
            </svg>
            Twitter
          </Button>
          <Button
            onClick={() => loginWithProvider('GITHUB')}
            disabled={isLoading}
            variant="outline"
            className="h-10"
          >
            <svg className="w-4 h-4 mr-2" viewBox="0 0 24 24">
              {/* GitHub icon SVG */}
            </svg>
            GitHub
          </Button>
        </div>

        {/* Email Login Section */}
        <div className="space-y-3">
          <Button
            onClick={() => setShowEmailForm(!showEmailForm)}
            variant="outline"
            className="w-full"
          >
            Continue with Email
          </Button>
          {showEmailForm && (
            <div className="space-y-2">
              <Label htmlFor="email">Email Address</Label>
              <Input
                id="email"
                type="email"
                placeholder="Enter your email address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
              <Button
                onClick={handleEmailLogin}
                disabled={!email || isLoading}
                className="w-full"
              >
                Send Magic Link
              </Button>
            </div>
          )}
        </div>

        {/* SMS Login Section */}
        <div className="space-y-3">
          <Button
            onClick={() => setShowSMSForm(!showSMSForm)}
            variant="outline"
            className="w-full"
          >
            Continue with Phone
          </Button>
          {showSMSForm && (
            <div className="space-y-2">
              <Label htmlFor="phone">Phone Number</Label>
              <Input
                id="phone"
                type="tel"
                placeholder="Enter your phone number"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
              />
              <Button
                onClick={handleSMSLogin}
                disabled={!phoneNumber || isLoading}
                className="w-full"
              >
                Send Verification Code
              </Button>
            </div>
          )}
        </div>

        {error && (
          <Alert variant="destructive">
            <AlertDescription>
              {error.message || "Authentication failed. Please try again."}
            </AlertDescription>
          </Alert>
        )}

        <div className="text-xs text-center text-muted-foreground">
          By connecting, you agree to our{" "}
          <a href="/terms" className="underline hover:text-foreground">
            Terms of Service
          </a>{" "}
          and{" "}
          <a href="/privacy" className="underline hover:text-foreground">
            Privacy Policy
          </a>
        </div>
      </CardContent>
    </Card>
  );
}
```

#### 5.2 Layout Provider Updates

**Update: `src/app/layout.tsx`**
Replace Supabase providers with Web3Auth providers using the official Web3Auth Wagmi integration:

```typescript
import { Web3AuthProvider } from '@web3auth/modal/react';
import { WagmiProvider } from '@web3auth/modal/react/wagmi';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { web3AuthConfig } from '@/lib/web3auth/config';

const queryClient = new QueryClient();

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className={inter.className}>
        <Web3AuthProvider config={web3AuthConfig}>
          <QueryClientProvider client={queryClient}>
            <WagmiProvider>
              <ThemeProvider
                attribute="class"
                defaultTheme="system"
                enableSystem
                disableTransitionOnChange
              >
                <Toaster />
                {children}
              </ThemeProvider>
            </WagmiProvider>
          </QueryClientProvider>
        </Web3AuthProvider>
      </body>
    </html>
  );
}
```

**Note**: This layout uses the [Web3Auth Wagmi integration](https://web3auth.io/docs/sdk/web/react/ethereum-hooks) which provides a custom `WagmiProvider` that seamlessly integrates with Web3Auth Smart Accounts.

#### 5.3 User Authentication Guards

**Update: `src/lib/auth/user-guards.ts`**
Replace Supabase user type guards with Web3Auth equivalents:

```typescript
import { getWeb3AuthSession, getSessionUserData } from '@/lib/web3auth/session';

export interface Web3AuthUser {
  email: string;
  name: string;
  picture?: string;
  smartAccountAddress: string;
  verifierId: string;
  typeOfLogin: string;
  isMfaEnabled: boolean;
}

export async function getCurrentWeb3AuthUser(): Promise<Web3AuthUser | null> {
  try {
    const session = await getWeb3AuthSession();
    if (!session) return null;

    const userData = getSessionUserData(session);
    return {
      email: userData.email,
      name: userData.name,
      picture: userData.picture,
      smartAccountAddress: userData.smartAccountAddress,
      verifierId: userData.verifierId,
      typeOfLogin: userData.typeOfLogin,
      isMfaEnabled: session.userInfo.isMfaEnabled || false,
    };
  } catch (error) {
    console.error('Failed to get current Web3Auth user:', error);
    return null;
  }
}

export function isWeb3AuthUser(user: any): user is Web3AuthUser {
  return (
    user &&
    typeof user.email === 'string' &&
    typeof user.smartAccountAddress === 'string' &&
    typeof user.verifierId === 'string' &&
    typeof user.typeOfLogin === 'string'
  );
}

export async function requireWeb3AuthUser(): Promise<Web3AuthUser> {
  const user = await getCurrentWeb3AuthUser();
  if (!user) {
    throw new Error('Authentication required');
  }
  return user;
}
```

### Phase 6: Advanced Features and Optimizations

#### 6.1 Smart Account Enhanced Features

**Create: `src/lib/web3auth/smart-account-features.ts`**

```typescript
import { useWeb3AuthIntegration } from './hooks';
import { useAccount, usePublicClient, useWalletClient } from 'wagmi';
import { parseEther, formatEther } from 'viem';

export const useSmartAccountFeatures = () => {
  const { isConnected, web3authProvider } = useWeb3AuthIntegration();
  const { address: smartAccountAddress } = useAccount();
  const publicClient = usePublicClient();
  const { data: walletClient } = useWalletClient();

  // Batch multiple transactions
  const executeBatchTransactions = async (transactions: any[]) => {
    if (!walletClient || !smartAccountAddress) {
      throw new Error('Wallet not connected');
    }

    try {
      // Smart Account batch transaction logic
      const batchTxHash = await walletClient.sendTransaction({
        account: smartAccountAddress,
        to: smartAccountAddress, // Smart Account contract
        data: encodeBatchTransactionData(transactions),
        value: parseEther('0'),
      });

      return batchTxHash;
    } catch (error) {
      console.error('Batch transaction failed:', error);
      throw error;
    }
  };

  // Sponsored transaction (gasless)
  const executeSponsoredTransaction = async (to: string, data: string, value: string = '0') => {
    if (!walletClient || !smartAccountAddress) {
      throw new Error('Wallet not connected');
    }

    try {
      // Use paymaster for sponsored transaction
      const txHash = await walletClient.sendTransaction({
        account: smartAccountAddress,
        to,
        data,
        value: parseEther(value),
        // Paymaster configuration handled by Web3Auth Smart Account
      });

      return txHash;
    } catch (error) {
      console.error('Sponsored transaction failed:', error);
      throw error;
    }
  };

  // Set spending limits
  const setSpendingLimit = async (
    tokenAddress: string,
    limitAmount: string,
    timeWindow: number
  ) => {
    if (!walletClient || !smartAccountAddress) {
      throw new Error('Wallet not connected');
    }

    try {
      const txHash = await walletClient.sendTransaction({
        account: smartAccountAddress,
        to: smartAccountAddress,
        data: encodeSpendingLimitData(tokenAddress, limitAmount, timeWindow),
        value: parseEther('0'),
      });

      return txHash;
    } catch (error) {
      console.error('Setting spending limit failed:', error);
      throw error;
    }
  };

  // Enable social recovery
  const setupSocialRecovery = async (guardians: string[], threshold: number) => {
    if (!walletClient || !smartAccountAddress) {
      throw new Error('Wallet not connected');
    }

    try {
      const txHash = await walletClient.sendTransaction({
        account: smartAccountAddress,
        to: smartAccountAddress,
        data: encodeSocialRecoveryData(guardians, threshold),
        value: parseEther('0'),
      });

      return txHash;
    } catch (error) {
      console.error('Social recovery setup failed:', error);
      throw error;
    }
  };

  return {
    isReady: isConnected && !!smartAccountAddress,
    smartAccountAddress,
    executeBatchTransactions,
    executeSponsoredTransaction,
    setSpendingLimit,
    setupSocialRecovery,
  };
};

// Helper functions for encoding transaction data
function encodeBatchTransactionData(transactions: any[]): string {
  // Implementation for encoding batch transaction data
  // This would use the specific Smart Account contract ABI
  return '0x'; // Placeholder
}

function encodeSpendingLimitData(
  tokenAddress: string,
  limitAmount: string,
  timeWindow: number
): string {
  // Implementation for encoding spending limit data
  return '0x'; // Placeholder
}

function encodeSocialRecoveryData(guardians: string[], threshold: number): string {
  // Implementation for encoding social recovery data
  return '0x'; // Placeholder
}
```

#### 6.2 Multi-Chain Network Management

**Create: `src/lib/web3auth/multi-chain-manager.ts`**

```typescript
import { useSwitchChain } from 'wagmi';
import { useWeb3AuthIntegration } from './hooks';

export const SUPPORTED_CHAINS = {
  ethereum: {
    id: 1,
    name: 'Ethereum',
    nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 },
    rpcUrls: ['https://eth.llamarpc.com'],
    blockExplorers: [{ name: 'Etherscan', url: 'https://etherscan.io' }],
  },
  sepolia: {
    id: 11155111,
    name: 'Sepolia',
    nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 },
    rpcUrls: ['https://eth-sepolia.g.alchemy.com/v2/demo'],
    blockExplorers: [{ name: 'Etherscan', url: 'https://sepolia.etherscan.io' }],
  },
  polygon: {
    id: 137,
    name: 'Polygon',
    nativeCurrency: { name: 'MATIC', symbol: 'MATIC', decimals: 18 },
    rpcUrls: ['https://polygon.llamarpc.com'],
    blockExplorers: [{ name: 'PolygonScan', url: 'https://polygonscan.com' }],
  },
  polygonAmoy: {
    id: 80002,
    name: 'Polygon Amoy',
    nativeCurrency: { name: 'MATIC', symbol: 'MATIC', decimals: 18 },
    rpcUrls: ['https://rpc-amoy.polygon.technology'],
    blockExplorers: [{ name: 'PolygonScan', url: 'https://amoy.polygonscan.com' }],
  },
  base: {
    id: 8453,
    name: 'Base',
    nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 },
    rpcUrls: ['https://mainnet.base.org'],
    blockExplorers: [{ name: 'BaseScan', url: 'https://basescan.org' }],
  },
  baseSepolia: {
    id: 84532,
    name: 'Base Sepolia',
    nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 },
    rpcUrls: ['https://sepolia.base.org'],
    blockExplorers: [{ name: 'BaseScan', url: 'https://sepolia.basescan.org' }],
  },
  arbitrum: {
    id: 42161,
    name: 'Arbitrum One',
    nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 },
    rpcUrls: ['https://arb1.arbitrum.io/rpc'],
    blockExplorers: [{ name: 'Arbiscan', url: 'https://arbiscan.io' }],
  },
  arbitrumSepolia: {
    id: 421614,
    name: 'Arbitrum Sepolia',
    nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 },
    rpcUrls: ['https://sepolia-rollup.arbitrum.io/rpc'],
    blockExplorers: [{ name: 'Arbiscan', url: 'https://sepolia.arbiscan.io' }],
  },
} as const;

export type SupportedChainId = keyof typeof SUPPORTED_CHAINS;

export const useMultiChainManager = () => {
  const { isConnected } = useWeb3AuthIntegration();
  const { switchChain, isPending: isSwitching } = useSwitchChain();

  const switchToChain = async (chainId: SupportedChainId) => {
    if (!isConnected) {
      throw new Error('Wallet not connected');
    }

    try {
      const chain = SUPPORTED_CHAINS[chainId];
      await switchChain({ chainId: chain.id });
    } catch (error) {
      console.error(`Failed to switch to ${chainId}:`, error);
      throw error;
    }
  };

  const getChainInfo = (chainId: SupportedChainId) => {
    return SUPPORTED_CHAINS[chainId];
  };

  const getAllSupportedChains = () => {
    return Object.entries(SUPPORTED_CHAINS).map(([key, chain]) => ({
      key: key as SupportedChainId,
      ...chain,
    }));
  };

  return {
    switchToChain,
    getChainInfo,
    getAllSupportedChains,
    isSwitching,
    isReady: isConnected,
  };
};
```

#### 6.3 Ethereum Hooks Integration with Wagmi

**Create: `src/lib/web3auth/ethereum-hooks.ts`**
Web3Auth provides seamless integration with [Wagmi hooks for Ethereum functionality](https://web3auth.io/docs/sdk/web/react/ethereum-hooks). All standard Wagmi hooks work directly with Web3Auth Smart Accounts:

```typescript
import {
  useAccount,
  useBalance,
  useSendTransaction,
  useWaitForTransactionReceipt,
  useChainId,
  useSwitchChain,
  useReadContract,
  useWriteContract,
  useWatchContractEvent,
  useEstimateGas,
  useGasPrice,
  useBlockNumber,
  useTransaction,
  useTransactionReceipt,
} from 'wagmi';
import { formatUnits, parseEther, formatEther, Hex } from 'viem';
import { useWeb3AuthIntegration } from './hooks';

// Enhanced balance hook with Web3Auth integration
export const useWeb3AuthBalance = () => {
  const { isConnected } = useWeb3AuthIntegration();
  const { address } = useAccount();
  const {
    data: balance,
    isLoading,
    error,
    refetch,
  } = useBalance({
    address,
    query: { enabled: isConnected && !!address },
  });

  return {
    balance: balance
      ? {
          value: balance.value,
          decimals: balance.decimals,
          symbol: balance.symbol,
          formatted: formatUnits(balance.value, balance.decimals),
        }
      : null,
    isLoading,
    error,
    refetch,
    isReady: isConnected && !!address,
  };
};

// Enhanced transaction sending with Web3Auth Smart Account
export const useWeb3AuthSendTransaction = () => {
  const { isConnected } = useWeb3AuthIntegration();
  const { data: hash, error, isPending, sendTransaction, reset } = useSendTransaction();

  const {
    isLoading: isConfirming,
    isSuccess: isConfirmed,
    data: receipt,
  } = useWaitForTransactionReceipt({ hash });

  const sendEther = async (to: Hex, amount: string) => {
    if (!isConnected) {
      throw new Error('Web3Auth not connected');
    }

    try {
      sendTransaction({
        to,
        value: parseEther(amount),
      });
    } catch (error) {
      console.error('Transaction failed:', error);
      throw error;
    }
  };

  const sendTransaction = async (params: { to: Hex; value?: bigint; data?: Hex }) => {
    if (!isConnected) {
      throw new Error('Web3Auth not connected');
    }

    try {
      sendTransaction(params);
    } catch (error) {
      console.error('Transaction failed:', error);
      throw error;
    }
  };

  return {
    sendEther,
    sendTransaction: sendTransaction,
    hash,
    isLoading: isPending,
    isConfirming,
    isConfirmed,
    receipt,
    error,
    reset,
    isReady: isConnected,
  };
};

// Enhanced chain switching with Web3Auth
export const useWeb3AuthChainSwitching = () => {
  const { isConnected } = useWeb3AuthIntegration();
  const chainId = useChainId();
  const { chains, switchChain, isPending, error } = useSwitchChain();

  const switchToChain = async (targetChainId: number) => {
    if (!isConnected) {
      throw new Error('Web3Auth not connected');
    }

    try {
      await switchChain({ chainId: targetChainId });
    } catch (error) {
      console.error('Chain switch failed:', error);
      throw error;
    }
  };

  const getCurrentChain = () => {
    return chains.find((chain) => chain.id === chainId);
  };

  return {
    currentChainId: chainId,
    currentChain: getCurrentChain(),
    availableChains: chains,
    switchToChain,
    isSwitching: isPending,
    error,
    isReady: isConnected,
  };
};

// Contract interaction hooks with Web3Auth
export const useWeb3AuthContractRead = (config: any) => {
  const { isConnected } = useWeb3AuthIntegration();

  return useReadContract({
    ...config,
    query: {
      ...config.query,
      enabled: isConnected && config.query?.enabled !== false,
    },
  });
};

export const useWeb3AuthContractWrite = (config: any) => {
  const { isConnected } = useWeb3AuthIntegration();
  const result = useWriteContract();

  const writeContract = async (args: any) => {
    if (!isConnected) {
      throw new Error('Web3Auth not connected');
    }

    try {
      return await result.writeContract({
        ...config,
        ...args,
      });
    } catch (error) {
      console.error('Contract write failed:', error);
      throw error;
    }
  };

  return {
    ...result,
    writeContract,
    isReady: isConnected,
  };
};

// Gas estimation with Web3Auth
export const useWeb3AuthGasEstimation = () => {
  const { isConnected } = useWeb3AuthIntegration();
  const { data: gasPrice } = useGasPrice();

  const estimateTransactionGas = async (params: { to: Hex; value?: bigint; data?: Hex }) => {
    if (!isConnected) {
      throw new Error('Web3Auth not connected');
    }

    // Use Wagmi's useEstimateGas hook programmatically
    // Implementation would depend on specific transaction parameters
    return {
      gasLimit: BigInt(21000), // Placeholder
      gasPrice: gasPrice || BigInt(0),
      estimatedCost: gasPrice ? gasPrice * BigInt(21000) : BigInt(0),
    };
  };

  return {
    gasPrice,
    estimateTransactionGas,
    isReady: isConnected,
  };
};

// Block and transaction monitoring
export const useWeb3AuthBlockchain = () => {
  const { isConnected } = useWeb3AuthIntegration();
  const { data: blockNumber } = useBlockNumber({ watch: true });

  const getTransaction = (hash: Hex) => {
    return useTransaction({ hash });
  };

  const getTransactionReceipt = (hash: Hex) => {
    return useTransactionReceipt({ hash });
  };

  return {
    currentBlock: blockNumber,
    getTransaction,
    getTransactionReceipt,
    isReady: isConnected,
  };
};

// Comprehensive Web3Auth + Wagmi integration hook
export const useWeb3AuthEthereum = () => {
  const web3Auth = useWeb3AuthIntegration();
  const balance = useWeb3AuthBalance();
  const transactions = useWeb3AuthSendTransaction();
  const chainSwitching = useWeb3AuthChainSwitching();
  const blockchain = useWeb3AuthBlockchain();

  return {
    // Web3Auth integration
    ...web3Auth,

    // Ethereum functionality
    balance,
    transactions,
    chainSwitching,
    blockchain,

    // Combined status
    isFullyReady: web3Auth.isConnected && balance.isReady,
  };
};
```

#### 6.4 Ethereum Component Examples

**Create: `src/components/ethereum/balance-display.tsx`**

```typescript
'use client';

import { useWeb3AuthBalance } from '@/lib/web3auth/ethereum-hooks';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

export function BalanceDisplay() {
  const { balance, isLoading, error, refetch } = useWeb3AuthBalance();

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Account Balance</CardTitle>
        </CardHeader>
        <CardContent>
          <Skeleton className="h-8 w-32" />
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Account Balance</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-red-500">Error: {error.message}</p>
          <button onClick={() => refetch()} className="mt-2 text-blue-500">
            Retry
          </button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Account Balance</CardTitle>
      </CardHeader>
      <CardContent>
        {balance ? (
          <div className="text-2xl font-bold">
            {balance.formatted} {balance.symbol}
          </div>
        ) : (
          <div className="text-muted-foreground">No balance data</div>
        )}
      </CardContent>
    </Card>
  );
}
```

**Create: `src/components/ethereum/send-transaction.tsx`**

```typescript
'use client';

import { useState } from 'react';
import { useWeb3AuthSendTransaction } from '@/lib/web3auth/ethereum-hooks';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Hex } from 'viem';

export function SendTransaction() {
  const [recipient, setRecipient] = useState('');
  const [amount, setAmount] = useState('');

  const {
    sendEther,
    hash,
    isLoading,
    isConfirming,
    isConfirmed,
    error,
    reset
  } = useWeb3AuthSendTransaction();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!recipient || !amount) return;

    try {
      await sendEther(recipient as Hex, amount);
    } catch (error) {
      console.error('Transaction failed:', error);
    }
  };

  const handleReset = () => {
    reset();
    setRecipient('');
    setAmount('');
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Send Transaction</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label htmlFor="recipient">Recipient Address</Label>
            <Input
              id="recipient"
              value={recipient}
              onChange={(e) => setRecipient(e.target.value)}
              placeholder="0x..."
              required
            />
          </div>

          <div>
            <Label htmlFor="amount">Amount (ETH)</Label>
            <Input
              id="amount"
              type="number"
              step="0.000000001"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0.01"
              required
            />
          </div>

          <Button
            type="submit"
            disabled={isLoading || isConfirming || !recipient || !amount}
            className="w-full"
          >
            {isLoading ? 'Confirming...' : 'Send Transaction'}
          </Button>
        </form>

        {hash && (
          <Alert>
            <AlertDescription>
              <div className="space-y-2">
                <div>Transaction Hash: {hash}</div>
                {isConfirming && <div>Waiting for confirmation...</div>}
                {isConfirmed && <div>Transaction confirmed!</div>}
              </div>
            </AlertDescription>
          </Alert>
        )}

        {error && (
          <Alert variant="destructive">
            <AlertDescription>
              Error: {error.message}
              <Button onClick={handleReset} className="ml-2" size="sm">
                Reset
              </Button>
            </AlertDescription>
          </Alert>
        )}
      </CardContent>
    </Card>
  );
}
```

**Create: `src/components/ethereum/chain-switcher.tsx`**

```typescript
'use client';

import { useWeb3AuthChainSwitching } from '@/lib/web3auth/ethereum-hooks';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

export function ChainSwitcher() {
  const {
    currentChain,
    availableChains,
    switchToChain,
    isSwitching,
    error
  } = useWeb3AuthChainSwitching();

  return (
    <Card>
      <CardHeader>
        <CardTitle>Network Switcher</CardTitle>
        {currentChain && (
          <Badge variant="outline">
            Connected to {currentChain.name}
          </Badge>
        )}
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 gap-2">
          {availableChains.map((chain) => (
            <Button
              key={chain.id}
              onClick={() => switchToChain(chain.id)}
              disabled={currentChain?.id === chain.id || isSwitching}
              variant={currentChain?.id === chain.id ? "default" : "outline"}
              size="sm"
            >
              {chain.name}
            </Button>
          ))}
        </div>

        {error && (
          <div className="text-red-500 text-sm">
            Error: {error.message}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
```

#### 6.5 Integration with Existing Components

**Update existing wallet components to use Ethereum hooks:**

**Update: `src/components/public/usdc-balance-card.tsx`**

```typescript
'use client';

import { useWeb3AuthBalance } from '@/lib/web3auth/ethereum-hooks';
import { useTokenBalance } from '@/lib/web3/hooks/useTokenBalance';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

export function USDCBalanceCard() {
  const { balance: ethBalance, isLoading: ethLoading } = useWeb3AuthBalance();
  const { balance: usdcBalance, isLoading: usdcLoading } = useTokenBalance({
    tokenAddress: '0xA0b86a33E6441E7E0E7e9e1f8E1f8E1f8E1f8E1f', // USDC address
  });

  if (ethLoading || usdcLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Wallet Balance</CardTitle>
        </CardHeader>
        <CardContent>
          <Skeleton className="h-6 w-24 mb-2" />
          <Skeleton className="h-6 w-24" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Wallet Balance</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {ethBalance && (
          <div className="flex justify-between">
            <span>{ethBalance.symbol}:</span>
            <span className="font-mono">{ethBalance.formatted}</span>
          </div>
        )}
        {usdcBalance && (
          <div className="flex justify-between">
            <span>USDC:</span>
            <span className="font-mono">{usdcBalance.formatted}</span>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
```

**Create: `src/components/ethereum/ethereum-dashboard.tsx`**

```typescript
'use client';

import { useWeb3AuthEthereum } from '@/lib/web3auth/ethereum-hooks';
import { BalanceDisplay } from './balance-display';
import { SendTransaction } from './send-transaction';
import { ChainSwitcher } from './chain-switcher';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export function EthereumDashboard() {
  const {
    isFullyReady,
    userInfo,
    smartAccountAddress,
    balance,
    chainSwitching
  } = useWeb3AuthEthereum();

  if (!isFullyReady) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center p-6">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
            <p className="text-muted-foreground">Loading Ethereum integration...</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Ethereum Integration Dashboard</CardTitle>
          <p className="text-sm text-muted-foreground">
            Powered by Web3Auth Smart Accounts and Wagmi
          </p>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <h3 className="font-semibold mb-2">Account Info</h3>
              <div className="space-y-1 text-sm">
                <div>Email: {userInfo?.email}</div>
                <div>Address: {smartAccountAddress?.slice(0, 10)}...</div>
                <div>Network: {chainSwitching.currentChain?.name}</div>
              </div>
            </div>
            <div>
              <h3 className="font-semibold mb-2">Balance</h3>
              <div className="text-lg font-mono">
                {balance.balance?.formatted} {balance.balance?.symbol}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <BalanceDisplay />
        <SendTransaction />
        <ChainSwitcher />
      </div>
    </div>
  );
}
```

### Phase 7: Testing and Validation

#### 7.1 Integration Testing Strategy

**Create: `src/lib/web3auth/__tests__/integration.test.ts`**

```typescript
import { describe, it, expect, beforeEach, afterEach } from '@jest/testing-library';
import { renderHook, act } from '@testing-library/react-hooks';
import { useWeb3AuthIntegration } from '../hooks';
import { useWeb3AuthBalance, useWeb3AuthSendTransaction } from '../ethereum-hooks';

// Mock Web3Auth and Wagmi
jest.mock('@web3auth/modal/react', () => ({
  useWeb3Auth: jest.fn(),
  useWeb3AuthConnect: jest.fn(),
  useWeb3AuthDisconnect: jest.fn(),
  useWeb3AuthUser: jest.fn(),
  useIdentityToken: jest.fn(),
}));

jest.mock('wagmi', () => ({
  useAccount: jest.fn(),
  useBalance: jest.fn(),
  useSendTransaction: jest.fn(),
  useWaitForTransactionReceipt: jest.fn(),
  useChainId: jest.fn(),
  useSwitchChain: jest.fn(),
}));

describe('Web3Auth Integration', () => {
  beforeEach(() => {
    // Setup test environment
  });

  afterEach(() => {
    // Cleanup
  });

  it('should initialize Web3Auth correctly', async () => {
    const { result } = renderHook(() => useWeb3AuthIntegration());

    expect(result.current.isConnected).toBe(false);
    expect(result.current.isLoading).toBe(false);
  });

  it('should handle login with modal', async () => {
    const { result } = renderHook(() => useWeb3AuthIntegration());

    await act(async () => {
      await result.current.loginWithModal();
    });

    // Assert login success
  });

  it('should handle provider-specific login', async () => {
    const { result } = renderHook(() => useWeb3AuthIntegration());

    await act(async () => {
      await result.current.loginWithProvider('GOOGLE');
    });

    // Assert provider login success
  });

  it('should handle email login', async () => {
    const { result } = renderHook(() => useWeb3AuthIntegration());

    await act(async () => {
      await result.current.loginWithEmail('test@example.com');
    });

    // Assert email login success
  });

  it('should handle logout', async () => {
    const { result } = renderHook(() => useWeb3AuthIntegration());

    await act(async () => {
      await result.current.logout();
    });

    expect(result.current.isConnected).toBe(false);
  });
});

describe('Ethereum Hooks Integration', () => {
  it('should fetch balance correctly', async () => {
    const { result } = renderHook(() => useWeb3AuthBalance());

    expect(result.current.isReady).toBeDefined();
    expect(result.current.balance).toBeDefined();
  });

  it('should handle transaction sending', async () => {
    const { result } = renderHook(() => useWeb3AuthSendTransaction());

    expect(result.current.sendEther).toBeDefined();
    expect(result.current.isReady).toBeDefined();
  });

  it('should handle chain switching', async () => {
    const { result } = renderHook(() => useWeb3AuthChainSwitching());

    expect(result.current.switchToChain).toBeDefined();
    expect(result.current.availableChains).toBeDefined();
  });
});
```

#### 7.2 Migration Validation Checklist

**Create: `MIGRATION_VALIDATION_CHECKLIST.md`**

```markdown
# Web3Auth Migration Validation Checklist

## Pre-Migration Validation

- [ ] Current Supabase authentication is working correctly
- [ ] All environment variables are documented
- [ ] Database backup is created
- [ ] User data export is completed

## Phase 1: Infrastructure Setup

- [ ] Web3Auth Client ID is configured
- [ ] Environment variables are set correctly
- [ ] Dependencies are installed without conflicts
- [ ] Build process completes successfully

## Phase 2: Core Authentication

- [ ] Web3Auth provider initializes correctly
- [ ] Wagmi integration works properly
- [ ] React Query setup is functional
- [ ] SSR support is working

## Phase 3: Authentication Flow

- [ ] Web3Auth modal opens and functions
- [ ] Social login providers work (Google, Discord, Twitter, Facebook, GitHub)
- [ ] Email passwordless login works
- [ ] SMS passwordless login works
- [ ] JWT tokens are generated correctly
- [ ] Session management functions properly

## Phase 4: Backend Integration

- [ ] JWT tokens are validated by backend
- [ ] User creation API works with Web3Auth data
- [ ] Smart Account creation succeeds
- [ ] Wallet data is stored correctly in backend

## Phase 5: UI/UX Validation

- [ ] Login flow is intuitive and responsive
- [ ] Error messages are user-friendly
- [ ] Loading states are properly handled
- [ ] Responsive design works on all devices

## Phase 6: Advanced Features

- [ ] Multi-chain switching works
- [ ] Smart Account features are accessible
- [ ] Batch transactions can be executed
- [ ] Sponsored transactions work (if configured)

## Phase 6b: Ethereum Hooks Validation

- [ ] Wagmi integration works with Web3Auth
- [ ] Balance queries function correctly
- [ ] Transaction sending works with Smart Accounts
- [ ] Chain switching is functional
- [ ] Contract read operations work
- [ ] Contract write operations work
- [ ] Gas estimation is accurate
- [ ] Transaction receipt monitoring works
- [ ] Block number tracking functions
- [ ] All Wagmi hooks are compatible

## Phase 7: Security Validation

- [ ] JWT tokens are properly secured
- [ ] No sensitive data is exposed in client
- [ ] HTTPS is enforced in production
- [ ] Rate limiting is properly configured

## Performance Validation

- [ ] Page load times are acceptable
- [ ] Authentication flow is fast
- [ ] No memory leaks in long-running sessions
- [ ] Bundle size increase is reasonable

## User Experience Validation

- [ ] Existing users can migrate smoothly
- [ ] New user onboarding is seamless
- [ ] Error handling provides clear guidance
- [ ] Help documentation is updated
```

### Phase 8: Backend Integration - Golang Authentication Migration

#### 8.1 Environment Variables Update

**Replace Supabase environment variables with Web3Auth configuration:**

**Current Supabase Configuration (Remove):**

```env
SUPABASE_URL=https://boavmuetuqpwpwcolzyr.supabase.co
SUPABASE_JWT_SECRET=yLGVcL5UC+w3GYsjVXolyWMc3opy+DrXa3js3fXMcw1JFpUf1kVmKqxhntNHNqRWuqjRJ9ehUcLcfaSTFwLoTA==
```

**New Web3Auth Configuration (Add):**

```env
# Web3Auth Configuration
WEB3AUTH_CLIENT_ID=BO3nb2gu5FJjApgENutlzcQOy8ZS47QydOpfth-v8i9dM7yQINDd6dFQ
WEB3AUTH_JWKS_ENDPOINT=https://api-auth.web3auth.io/.well-known/jwks.json
WEB3AUTH_ISSUER=https://api-auth.web3auth.io
WEB3AUTH_AUDIENCE=BO3nb2gu5FJjApgENutlzcQOy8ZS47QydOpfth-v8i9dM7yQINDd6dFQ

# Development/Testing
WEB3AUTH_ENVIRONMENT=sapphire_devnet
WEB3AUTH_DEBUG=true

# Production (when ready)
# WEB3AUTH_ENVIRONMENT=sapphire_mainnet
# WEB3AUTH_DEBUG=false
```

#### 8.2 Golang Backend Authentication Migration

**Key Changes to `internal/auth/middleware.go`:**

1. **Replace Supabase JWT validation with Web3Auth JWKS validation**
2. **Update claims structure for Web3Auth tokens**
3. **Add automatic user creation for new Web3Auth users**
4. **Support Smart Account address storage**

**Updated Claims Structure:**

```go
// Replace SupabaseClaims with Web3AuthClaims
type Web3AuthClaims struct {
    jwt.RegisteredClaims
    Email           string                 `json:"email"`
    Sub             string                 `json:"sub"`             // User ID from Web3Auth
    Name            string                 `json:"name"`
    Picture         string                 `json:"picture"`
    Verifier        string                 `json:"verifier"`        // Login method (google, discord, etc.)
    VerifierId      string                 `json:"verifierId"`      // ID from the verifier
    WalletAddress   string                 `json:"walletAddress"`   // Smart Account address
    PublicKey       string                 `json:"publicKey"`       // User's public key
    AppMetadata     map[string]interface{} `json:"app_metadata"`
    UserMetadata    map[string]interface{} `json:"user_metadata"`
}
```

**Key Authentication Changes:**

```go
// Replace validateSupabaseToken with validateWeb3AuthToken
func (ac *AuthClient) validateWeb3AuthToken(tokenString string) (*Web3AuthClaims, error) {
    // Uses JWKS for public key validation instead of shared secret
    // Supports RS256 algorithm instead of HS256
    // Validates against Web3Auth issuer and audience
    // Caches public keys for performance
}

// Add automatic user creation with Smart Account wallet
func (ac *AuthClient) createUserFromWeb3AuthClaims(ctx context.Context, queries *db.Queries, claims *Web3AuthClaims) (db.User, error) {
    // Creates new users automatically on first Web3Auth login
    // Stores wallet address and verifier information
    // Associates with appropriate account
    // Creates Smart Account wallet via /wallets API endpoint
}
```

#### 8.3 Database Schema Updates

**Add migration for Web3Auth support:**

```sql
-- Add Web3Auth columns to users table
ALTER TABLE users ADD COLUMN web3auth_id VARCHAR(255) UNIQUE;
ALTER TABLE users ADD COLUMN verifier VARCHAR(100);
ALTER TABLE users ADD COLUMN verifier_id VARCHAR(255);

-- Create indexes for performance
CREATE INDEX idx_users_web3auth_id ON users(web3auth_id);
```

**Add new wallet type for Smart Accounts:**

```sql
-- Add new wallet type for Web3Auth Smart Accounts (if not already exists)
-- This extends the existing wallet_type enum to include 'web3auth'
ALTER TYPE wallet_type ADD VALUE 'web3auth';

-- Add Web3Auth specific columns to wallets table
ALTER TABLE wallets ADD COLUMN web3auth_user_id VARCHAR(255);
ALTER TABLE wallets ADD COLUMN smart_account_type VARCHAR(50); -- 'web3auth_eoa', 'web3auth_smart_account'
ALTER TABLE wallets ADD COLUMN deployment_status VARCHAR(50); -- 'pending', 'deployed', 'failed'

-- Create indexes for Web3Auth wallet lookups
CREATE INDEX idx_wallets_web3auth_user_id ON wallets(web3auth_user_id);
CREATE INDEX idx_wallets_smart_account_type ON wallets(smart_account_type);
CREATE INDEX idx_wallets_deployment_status ON wallets(deployment_status);
```

**Note**: This maintains complete separation from Circle wallet functionality. Circle wallets continue to use `wallet_type = 'circle'` while Web3Auth Smart Accounts use `wallet_type = 'web3auth'`.

**Update SQL queries in `queries.sql`:**

```sql
-- name: GetUserByWeb3AuthID :one
SELECT * FROM users WHERE web3auth_id = $1 LIMIT 1;

-- name: CreateUserWithWeb3Auth :one
INSERT INTO users (
    account_id, email, web3auth_id, verifier, verifier_id, role, created_at, updated_at
) VALUES (
    $1, $2, $3, $4, $5, $6, NOW(), NOW()
) RETURNING *;

-- name: GetWalletsByWeb3AuthUserID :many
SELECT * FROM wallets WHERE web3auth_user_id = $1;

-- name: GetPrimaryWeb3AuthWallet :one
SELECT * FROM wallets
WHERE web3auth_user_id = $1
AND wallet_type = 'web3auth'
AND is_primary = true
LIMIT 1;
```

#### 8.4 Authentication Flow Comparison

**Before (Supabase):**

1. Frontend sends Supabase JWT with shared secret validation
2. Backend validates using `SUPABASE_JWT_SECRET`
3. User lookup by `supabase_id`
4. Manual user creation required

**After (Web3Auth):**

1. Frontend sends Web3Auth JWT with public key validation
2. Backend validates using JWKS from `WEB3AUTH_JWKS_ENDPOINT`
3. User lookup by `web3auth_id`
4. Automatic user creation if not exists
5. Smart Account address stored and tracked
6. Support for multiple login providers

#### 8.5 Updated AuthClient Initialization

**Update main application file:**

```go
func main() {
    // Replace Supabase auth client initialization
    // Old: authClient := auth.NewAuthClient(os.Getenv("SUPABASE_JWT_SECRET"))

    // New: Web3Auth client initialization
    authClient := auth.NewAuthClient()

    // Validate required environment variables
    if authClient.Web3AuthClientID == "" {
        log.Fatal("WEB3AUTH_CLIENT_ID environment variable is required")
    }
    if authClient.Web3AuthJWKSURL == "" {
        log.Fatal("WEB3AUTH_JWKS_ENDPOINT environment variable is required")
    }
    if authClient.Web3AuthIssuer == "" {
        log.Fatal("WEB3AUTH_ISSUER environment variable is required")
    }
    if authClient.Web3AuthAudience == "" {
        log.Fatal("WEB3AUTH_AUDIENCE environment variable is required")
    }

    // Continue with application setup...
}
```

#### 8.6 Key Benefits of Web3Auth Backend Integration

1. **Enhanced Security**: Public key cryptography instead of shared secrets
2. **Auto User Creation**: Seamless onboarding for new Web3Auth users
3. **Multi-Provider Support**: Single backend handles all Web3Auth login methods
4. **Smart Account Integration**: Direct wallet address association
5. **Scalable Architecture**: JWKS caching and validation optimization
6. **Future-Proof**: Built on modern Web3 authentication standards

#### 8.7 Smart Account Wallet Creation Integration

**Create Smart Account wallets using existing `/wallets` API endpoint:**

```go
// Add to internal/auth/middleware.go or create new service file
func (ac *AuthClient) createSmartAccountWallet(ctx context.Context, queries *db.Queries, user db.User, smartAccountAddress string) error {
    // Prepare wallet creation request for Smart Account
    walletParams := db.CreateWalletParams{
        WorkspaceID:   user.WorkspaceID, // Get from user's workspace
        WalletType:    "web3auth",  // New wallet type for Web3Auth Smart Accounts
        WalletAddress: smartAccountAddress,
        NetworkType:   "ethereum", // Default network, can be updated based on user choice
        Nickname:      pgtype.Text{String: "Web3Auth Smart Account", Valid: true},
        IsPrimary:     pgtype.Bool{Bool: true, Valid: true},
        Verified:      pgtype.Bool{Bool: true, Valid: true},
        Web3AuthUserID: pgtype.Text{String: user.Web3AuthID, Valid: true},
        SmartAccountType: pgtype.Text{String: "web3auth_smart_account", Valid: true},
        DeploymentStatus: pgtype.Text{String: "deployed", Valid: true},
        Metadata: json.Marshal(map[string]interface{}{
            "created_via": "web3auth_auto_creation",
            "verifier": user.Verifier,
            "verifier_id": user.VerifierID,
            "created_at": time.Now().UTC(),
        }),
    }

    // Create wallet using existing database function
    wallet, err := queries.CreateWallet(ctx, walletParams)
    if err != nil {
        return fmt.Errorf("failed to create Smart Account wallet: %w", err)
    }

    logger.Log.Info("Created Smart Account wallet for Web3Auth user",
        zap.String("user_id", user.ID.String()),
        zap.String("wallet_id", wallet.ID.String()),
        zap.String("wallet_address", wallet.WalletAddress),
        zap.String("web3auth_id", user.Web3AuthID),
    )

    return nil
}

// Update the user creation function to include wallet creation
func (ac *AuthClient) createUserFromWeb3AuthClaims(ctx context.Context, queries *db.Queries, claims *Web3AuthClaims) (db.User, error) {
    // Create account first
    account, err := queries.CreateAccount(ctx, db.CreateAccountParams{
        AccountType: "user",
        // Add other required fields based on your schema
    })
    if err != nil {
        return db.User{}, fmt.Errorf("failed to create account: %w", err)
    }

    // Create user
    user, err := queries.CreateUserWithWeb3Auth(ctx, db.CreateUserWithWeb3AuthParams{
        AccountID:    account.ID,
        Email:        claims.Email,
        Web3AuthID:   claims.Sub,
        Verifier:     claims.Verifier,
        VerifierID:   claims.VerifierId,
        Role:         "user",
    })
    if err != nil {
        return db.User{}, fmt.Errorf("failed to create user: %w", err)
    }

    // Create Smart Account wallet using existing API logic
    if claims.WalletAddress != "" {
        err = ac.createSmartAccountWallet(ctx, queries, user, claims.WalletAddress)
        if err != nil {
            // Log error but don't fail user creation
            logger.Log.Error("Failed to create Smart Account wallet",
                zap.String("user_id", user.ID.String()),
                zap.String("wallet_address", claims.WalletAddress),
                zap.Error(err),
            )
        }
    }

    return user, nil
}
```

#### 8.8 Frontend-Backend Smart Account Integration

**Update frontend to call wallet creation API:**

```typescript
// Update: src/lib/web3auth/smart-account-integration.ts
export const createSmartAccountWallet = async (
  smartAccountAddress: string,
  networkType: string = 'ethereum',
  workspaceId: string
): Promise<any> => {
  try {
    const response = await fetch('/api/wallets', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${await getWeb3AuthToken()}`,
        'X-Workspace-ID': workspaceId,
      },
      body: JSON.stringify({
        wallet_type: 'web3auth',
        wallet_address: smartAccountAddress,
        network_type: networkType,
        nickname: 'Web3Auth Smart Account',
        is_primary: true,
        verified: true,
        metadata: {
          created_via: 'web3auth',
          smart_account_type: 'web3auth_smart_account',
          deployment_status: 'deployed',
        },
      }),
    });

    if (!response.ok) {
      throw new Error(`Failed to create wallet: ${response.statusText}`);
    }

    const wallet = await response.json();

    logger.Log.info('Smart Account wallet created successfully', {
      wallet_id: wallet.id,
      wallet_address: wallet.wallet_address,
    });

    return wallet;
  } catch (error) {
    logger.Log.error('Failed to create Smart Account wallet', { error });
    throw error;
  }
};
```

#### 8.9 Separation from Circle Wallet Functionality

**Ensuring no overlap with existing Circle wallet features:**

1. **Different Wallet Types**:

   - Circle wallets: `wallet_type = 'circle'`
   - Web3Auth Smart Accounts: `wallet_type = 'web3auth'`

2. **Separate API Endpoints**:

   - Circle wallets: `/api/circle/wallets`
   - Web3Auth Smart Accounts: `/api/wallets` (existing endpoint)

3. **Independent User Flows**:

   - Circle wallet creation remains unchanged
   - Web3Auth Smart Account creation is automatic during authentication
   - Users can have both types of wallets simultaneously

4. **Database Separation**:

   - Circle-specific data remains in existing columns
   - Web3Auth-specific data in new columns (`web3auth_user_id`, `smart_account_type`, etc.)

5. **UI Separation**:
   - Circle wallet components remain unchanged
   - New Web3Auth components handle Smart Account functionality
   - Clear distinction in wallet listings and management

#### 8.10 Required Database Schema Types

**Explicit database schema additions needed:**

```sql
-- Add to wallet_type enum (if using enum)
ALTER TYPE wallet_type ADD VALUE 'web3auth';

-- Add new columns to wallets table
ALTER TABLE wallets ADD COLUMN web3auth_user_id VARCHAR(255);
ALTER TABLE wallets ADD COLUMN smart_account_type VARCHAR(50) CHECK (smart_account_type IN ('web3auth_eoa', 'web3auth_smart_account'));
ALTER TABLE wallets ADD COLUMN deployment_status VARCHAR(50) CHECK (deployment_status IN ('pending', 'deployed', 'failed'));

-- Add indexes
CREATE INDEX idx_wallets_web3auth_user_id ON wallets(web3auth_user_id);
CREATE INDEX idx_wallets_smart_account_type ON wallets(smart_account_type);
CREATE INDEX idx_wallets_deployment_status ON wallets(deployment_status);

-- Add to users table
ALTER TABLE users ADD COLUMN web3auth_id VARCHAR(255) UNIQUE;
ALTER TABLE users ADD COLUMN verifier VARCHAR(100);
ALTER TABLE users ADD COLUMN verifier_id VARCHAR(255);

-- Add indexes for users
CREATE INDEX idx_users_web3auth_id ON users(web3auth_id);
```

#### 8.11 Backend Testing Checklist

- [ ] Web3Auth JWT tokens validate correctly
- [ ] JWKS endpoint accessible and cached properly
- [ ] User creation works for new Web3Auth users
- [ ] Smart Account wallet creation via `/wallets` API works
- [ ] Existing API key authentication still works
- [ ] Circle wallet functionality remains unaffected
- [ ] All login methods (Google, Discord, Email, SMS) work
- [ ] Token expiration is properly handled
- [ ] Error handling provides clear user feedback
- [ ] Performance meets requirements (< 200ms validation)
- [ ] Logging captures all necessary information
- [ ] Wallet type separation is maintained
- [ ] Database constraints are properly enforced

### Phase 9: Deployment and Production Considerations

#### 8.1 Production Environment Configuration

**Production Environment Variables:**

```env
# Production Web3Auth Configuration
WEB3AUTH_CLIENT_ID=BHgArYmWwSeq21czpcarYh0EVq2WWOzflX-NTK-tY1-1pauPzHKRRLgpABkmYiIV_og9jAvoIxQ8L3Smrwe04Lw
WEB3AUTH_NETWORK=sapphire_mainnet
WEB3AUTH_JWT_SECRET=your-production-jwt-secret

# Production Bundler/Paymaster URLs
WEB3AUTH_BUNDLER_URL_ETHEREUM=https://api.pimlico.io/v2/1/rpc?apikey=YOUR_PRODUCTION_PIMLICO_API_KEY
WEB3AUTH_PAYMASTER_URL_ETHEREUM=https://api.pimlico.io/v2/1/rpc?apikey=YOUR_PRODUCTION_PIMLICO_API_KEY

# Security Configuration
NEXTAUTH_SECRET=your-production-nextauth-secret
NEXTAUTH_URL=https://your-production-domain.com
```

#### 8.2 Monitoring and Analytics

**Create: `src/lib/web3auth/analytics.ts`**

```typescript
interface Web3AuthAnalyticsEvent {
  event: string;
  properties: Record<string, any>;
  userId?: string;
  timestamp: number;
}

export class Web3AuthAnalytics {
  private static instance: Web3AuthAnalytics;
  private events: Web3AuthAnalyticsEvent[] = [];

  static getInstance(): Web3AuthAnalytics {
    if (!Web3AuthAnalytics.instance) {
      Web3AuthAnalytics.instance = new Web3AuthAnalytics();
    }
    return Web3AuthAnalytics.instance;
  }

  track(event: string, properties: Record<string, any> = {}, userId?: string) {
    const analyticsEvent: Web3AuthAnalyticsEvent = {
      event,
      properties,
      userId,
      timestamp: Date.now(),
    };

    this.events.push(analyticsEvent);

    // Send to analytics service (e.g., Mixpanel, PostHog, etc.)
    this.sendToAnalytics(analyticsEvent);
  }

  private async sendToAnalytics(event: Web3AuthAnalyticsEvent) {
    try {
      // Example: Send to your analytics service
      await fetch('/api/analytics', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(event),
      });
    } catch (error) {
      console.error('Failed to send analytics event:', error);
    }
  }

  // Track Web3Auth specific events
  trackLogin(method: string, success: boolean, userId?: string) {
    this.track(
      'web3auth_login',
      {
        method,
        success,
        timestamp: Date.now(),
      },
      userId
    );
  }

  trackLogout(userId?: string) {
    this.track(
      'web3auth_logout',
      {
        timestamp: Date.now(),
      },
      userId
    );
  }

  trackSmartAccountCreation(success: boolean, userId?: string) {
    this.track(
      'smart_account_creation',
      {
        success,
        timestamp: Date.now(),
      },
      userId
    );
  }

  trackError(error: string, context: string, userId?: string) {
    this.track(
      'web3auth_error',
      {
        error,
        context,
        timestamp: Date.now(),
      },
      userId
    );
  }
}

// Usage in hooks
export const useWeb3AuthAnalytics = () => {
  const analytics = Web3AuthAnalytics.getInstance();
  return analytics;
};
```

#### 8.3 Error Handling and Recovery

**Create: `src/lib/web3auth/error-handler.ts`**

```typescript
export enum Web3AuthErrorCode {
  INITIALIZATION_FAILED = 'INITIALIZATION_FAILED',
  CONNECTION_FAILED = 'CONNECTION_FAILED',
  AUTHENTICATION_FAILED = 'AUTHENTICATION_FAILED',
  TOKEN_EXPIRED = 'TOKEN_EXPIRED',
  NETWORK_ERROR = 'NETWORK_ERROR',
  USER_CANCELLED = 'USER_CANCELLED',
  UNSUPPORTED_BROWSER = 'UNSUPPORTED_BROWSER',
  SMART_ACCOUNT_CREATION_FAILED = 'SMART_ACCOUNT_CREATION_FAILED',
}

export interface Web3AuthError {
  code: Web3AuthErrorCode;
  message: string;
  originalError?: Error;
  context?: Record<string, any>;
  timestamp: number;
}

export class Web3AuthErrorHandler {
  private static instance: Web3AuthErrorHandler;

  static getInstance(): Web3AuthErrorHandler {
    if (!Web3AuthErrorHandler.instance) {
      Web3AuthErrorHandler.instance = new Web3AuthErrorHandler();
    }
    return Web3AuthErrorHandler.instance;
  }

  handleError(error: any, context: string = ''): Web3AuthError {
    const web3AuthError: Web3AuthError = {
      code: this.mapErrorToCode(error),
      message: this.getErrorMessage(error),
      originalError: error,
      context: { context },
      timestamp: Date.now(),
    };

    // Log error for monitoring
    console.error('Web3Auth Error:', web3AuthError);

    // Send to error tracking service
    this.reportError(web3AuthError);

    return web3AuthError;
  }

  private mapErrorToCode(error: any): Web3AuthErrorCode {
    if (error?.message?.includes('User cancelled')) {
      return Web3AuthErrorCode.USER_CANCELLED;
    }
    if (error?.message?.includes('Network')) {
      return Web3AuthErrorCode.NETWORK_ERROR;
    }
    if (error?.message?.includes('token')) {
      return Web3AuthErrorCode.TOKEN_EXPIRED;
    }
    if (error?.message?.includes('initialization')) {
      return Web3AuthErrorCode.INITIALIZATION_FAILED;
    }
    if (error?.message?.includes('connection')) {
      return Web3AuthErrorCode.CONNECTION_FAILED;
    }
    if (error?.message?.includes('Smart Account')) {
      return Web3AuthErrorCode.SMART_ACCOUNT_CREATION_FAILED;
    }

    return Web3AuthErrorCode.AUTHENTICATION_FAILED;
  }

  private getErrorMessage(error: any): string {
    const userFriendlyMessages = {
      [Web3AuthErrorCode.USER_CANCELLED]: 'Authentication was cancelled. Please try again.',
      [Web3AuthErrorCode.NETWORK_ERROR]:
        'Network connection issue. Please check your internet connection.',
      [Web3AuthErrorCode.TOKEN_EXPIRED]: 'Your session has expired. Please log in again.',
      [Web3AuthErrorCode.INITIALIZATION_FAILED]:
        'Failed to initialize authentication. Please refresh the page.',
      [Web3AuthErrorCode.CONNECTION_FAILED]:
        'Failed to connect to authentication service. Please try again.',
      [Web3AuthErrorCode.SMART_ACCOUNT_CREATION_FAILED]:
        'Failed to create your smart account. Please contact support.',
      [Web3AuthErrorCode.UNSUPPORTED_BROWSER]:
        'Your browser is not supported. Please use a modern browser.',
    };

    const code = this.mapErrorToCode(error);
    return userFriendlyMessages[code] || 'An unexpected error occurred. Please try again.';
  }

  private async reportError(error: Web3AuthError) {
    try {
      await fetch('/api/errors', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(error),
      });
    } catch (reportingError) {
      console.error('Failed to report error:', reportingError);
    }
  }
}
```

### Phase 9: Migration Timeline and Rollback Strategy

#### 9.1 Migration Timeline

```markdown
# Web3Auth Migration Timeline

## Week 1: Preparation and Setup

- [ ] **Day 1-2**: Environment setup and dependency installation
- [ ] **Day 3-4**: Web3Auth configuration and provider setup
- [ ] **Day 5**: Initial integration testing

## Week 2: Core Implementation

- [ ] **Day 1-2**: Authentication flow implementation
- [ ] **Day 3-4**: Backend integration and API updates
- [ ] **Day 5**: Smart Account creation flow

## Week 3: UI/UX and Advanced Features

- [ ] **Day 1-2**: Component updates and UI integration
- [ ] **Day 3-4**: Multi-chain support and advanced features
- [ ] **Day 5**: Error handling and analytics

## Week 4: Testing and Validation

- [ ] **Day 1-2**: Integration testing and bug fixes
- [ ] **Day 3-4**: User acceptance testing
- [ ] **Day 5**: Performance optimization

## Week 5: Deployment Preparation

- [ ] **Day 1-2**: Production environment setup
- [ ] **Day 3-4**: Security audit and final testing
- [ ] **Day 5**: Deployment preparation and documentation

## Week 6: Deployment and Monitoring

- [ ] **Day 1**: Staged deployment to production
- [ ] **Day 2-3**: Monitoring and issue resolution
- [ ] **Day 4-5**: User migration and support
```

#### 9.2 Rollback Strategy

**Create: `ROLLBACK_STRATEGY.md`**

```markdown
# Web3Auth Migration Rollback Strategy

## Rollback Triggers

- Authentication failure rate > 5%
- Smart Account creation failure rate > 10%
- Critical security vulnerability discovered
- Performance degradation > 50%
- User satisfaction score < 70%

## Rollback Steps

### Immediate Rollback (< 1 hour)

1. **Revert deployment** to previous Supabase version
2. **Restore environment variables** to Supabase configuration
3. **Update DNS/CDN** to point to rollback version
4. **Notify users** of temporary service interruption

### Database Rollback (if needed)

1. **Stop all write operations** to user tables
2. **Restore database** from pre-migration backup
3. **Verify data integrity** and user account status
4. **Resume normal operations** with Supabase

### Communication Plan

1. **Internal notification** to development team
2. **User notification** via email/in-app message
3. **Status page update** with incident details
4. **Post-rollback analysis** and lessons learned

## Prevention Measures

- **Feature flags** for gradual rollout
- **Canary deployments** for subset of users
- **Real-time monitoring** of key metrics
- **Automated rollback triggers** for critical failures
```

### Phase 10: Post-Migration Support and Optimization

#### 10.1 User Migration Support

**Create: `src/components/migration/migration-helper.tsx`**

```typescript
'use client';

import { useState, useEffect } from 'react';
import { useWeb3AuthIntegration } from '@/lib/web3auth/hooks';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';

export function MigrationHelper() {
  const [migrationStatus, setMigrationStatus] = useState<'pending' | 'in-progress' | 'completed' | 'failed'>('pending');
  const [migrationSteps, setMigrationSteps] = useState<string[]>([]);
  const { isConnected, userInfo, smartAccountAddress } = useWeb3AuthIntegration();

  const handleMigration = async () => {
    setMigrationStatus('in-progress');
    setMigrationSteps(['Starting migration process...']);

    try {
      // Step 1: Verify Web3Auth connection
      setMigrationSteps(prev => [...prev, 'Verifying Web3Auth connection...']);
      if (!isConnected || !userInfo || !smartAccountAddress) {
        throw new Error('Web3Auth not properly connected');
      }

      // Step 2: Create backend user account
      setMigrationSteps(prev => [...prev, 'Creating user account...']);
      // Implementation for user creation

      // Step 3: Migrate user data
      setMigrationSteps(prev => [...prev, 'Migrating user data...']);
      // Implementation for data migration

      // Step 4: Create Smart Account
      setMigrationSteps(prev => [...prev, 'Setting up Smart Account...']);
      // Implementation for Smart Account creation

      // Step 5: Verify migration
      setMigrationSteps(prev => [...prev, 'Verifying migration...']);
      // Implementation for migration verification

      setMigrationSteps(prev => [...prev, 'Migration completed successfully!']);
      setMigrationStatus('completed');
    } catch (error) {
      console.error('Migration failed:', error);
      setMigrationSteps(prev => [...prev, `Migration failed: ${error.message}`]);
      setMigrationStatus('failed');
    }
  };

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle>Account Migration</CardTitle>
        <p className="text-sm text-muted-foreground">
          Migrate your account to Web3Auth for enhanced security and features
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        {migrationStatus === 'pending' && (
          <Button onClick={handleMigration} className="w-full">
            Start Migration
          </Button>
        )}

        {migrationStatus === 'in-progress' && (
          <div className="space-y-2">
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary mx-auto"></div>
            <div className="text-sm space-y-1">
              {migrationSteps.map((step, index) => (
                <div key={index} className="text-muted-foreground">
                  {index + 1}. {step}
                </div>
              ))}
            </div>
          </div>
        )}

        {migrationStatus === 'completed' && (
          <Alert>
            <AlertDescription>
              Migration completed successfully! You can now enjoy enhanced Web3 features.
            </AlertDescription>
          </Alert>
        )}

        {migrationStatus === 'failed' && (
          <Alert variant="destructive">
            <AlertDescription>
              Migration failed. Please contact support for assistance.
            </AlertDescription>
          </Alert>
        )}
      </CardContent>
    </Card>
  );
}
```

#### 10.2 Performance Monitoring

**Create: `src/lib/web3auth/performance-monitor.ts`**

```typescript
interface PerformanceMetric {
  name: string;
  value: number;
  timestamp: number;
  metadata?: Record<string, any>;
}

export class Web3AuthPerformanceMonitor {
  private static instance: Web3AuthPerformanceMonitor;
  private metrics: PerformanceMetric[] = [];

  static getInstance(): Web3AuthPerformanceMonitor {
    if (!Web3AuthPerformanceMonitor.instance) {
      Web3AuthPerformanceMonitor.instance = new Web3AuthPerformanceMonitor();
    }
    return Web3AuthPerformanceMonitor.instance;
  }

  startTimer(name: string): () => void {
    const startTime = performance.now();

    return () => {
      const endTime = performance.now();
      const duration = endTime - startTime;

      this.recordMetric(name, duration, {
        startTime,
        endTime,
      });
    };
  }

  recordMetric(name: string, value: number, metadata?: Record<string, any>) {
    const metric: PerformanceMetric = {
      name,
      value,
      timestamp: Date.now(),
      metadata,
    };

    this.metrics.push(metric);

    // Send to monitoring service
    this.sendToMonitoring(metric);
  }

  private async sendToMonitoring(metric: PerformanceMetric) {
    try {
      await fetch('/api/metrics', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(metric),
      });
    } catch (error) {
      console.error('Failed to send performance metric:', error);
    }
  }

  // Pre-defined performance tracking methods
  trackLoginTime(provider: string): () => void {
    return this.startTimer(`web3auth_login_${provider}`);
  }

  trackSmartAccountCreation(): () => void {
    return this.startTimer('smart_account_creation');
  }

  trackTokenGeneration(): () => void {
    return this.startTimer('jwt_token_generation');
  }

  getMetrics(): PerformanceMetric[] {
    return [...this.metrics];
  }

  clearMetrics(): void {
    this.metrics = [];
  }
}
```

## Final Implementation Summary

### Database Schema Requirements

**Explicit database types that need to be added:**

```sql
-- Users table additions
ALTER TABLE users ADD COLUMN web3auth_id VARCHAR(255) UNIQUE;
ALTER TABLE users ADD COLUMN verifier VARCHAR(100);
ALTER TABLE users ADD COLUMN verifier_id VARCHAR(255);
CREATE INDEX idx_users_web3auth_id ON users(web3auth_id);

-- Wallets table additions
ALTER TYPE wallet_type ADD VALUE 'web3auth';
ALTER TABLE wallets ADD COLUMN web3auth_user_id VARCHAR(255);
ALTER TABLE wallets ADD COLUMN smart_account_type VARCHAR(50) CHECK (smart_account_type IN ('web3auth_eoa', 'web3auth_smart_account'));
ALTER TABLE wallets ADD COLUMN deployment_status VARCHAR(50) CHECK (deployment_status IN ('pending', 'deployed', 'failed'));

-- Indexes for performance
CREATE INDEX idx_wallets_web3auth_user_id ON wallets(web3auth_user_id);
CREATE INDEX idx_wallets_smart_account_type ON wallets(smart_account_type);
CREATE INDEX idx_wallets_deployment_status ON wallets(deployment_status);
```

### Key Integration Points

1. **Smart Account Wallet Creation**: Uses existing `/wallets` API endpoint with `wallet_type = 'web3auth'`
2. **Circle Wallet Separation**: Complete separation maintained - Circle wallets use `wallet_type = 'circle'`
3. **Backend Authentication**: JWT validation with Web3Auth JWKS endpoint
4. **Automatic User Creation**: New Web3Auth users automatically get accounts and Smart Account wallets
5. **Multi-Chain Support**: 8 supported networks with proper bundler/paymaster configuration

### Web3Auth Configuration Used

- **Client ID**: `BO3nb2gu5FJjApgENutlzcQOy8ZS47QydOpfth-v8i9dM7yQINDd6dFQ`
- **Environment**: Sapphire Devnet (development)
- **Product**: Plug and Play
- **Platform**: Web Application
- **Chain**: EVM Based Chain

## Conclusion

This comprehensive Web3Auth migration plan provides a complete roadmap for transitioning from Supabase Authentication to Web3Auth with embedded Smart Accounts. The migration preserves the existing user experience while adding powerful Web3-native features including:

### Key Benefits of Migration:

- **Enhanced Security**: Multi-factor authentication and Smart Account security features
- **Web3-Native Experience**: Seamless integration with blockchain functionality
- **Multi-Chain Support**: Support for 8+ blockchain networks
- **Advanced Features**: Gasless transactions, batch operations, social recovery
- **Future-Proof Architecture**: Built on modern Web3 standards (ERC-4337)

### Migration Success Factors:

1. **Phased Implementation**: Gradual rollout minimizes risk
2. **Comprehensive Testing**: Extensive validation ensures reliability
3. **User-Centric Design**: Maintains familiar UX while adding Web3 capabilities
4. **Robust Error Handling**: Graceful failure management and recovery
5. **Performance Monitoring**: Real-time tracking ensures optimal performance

### Next Steps:

1. Review and approve the migration plan
2. Set up Web3Auth dashboard and obtain production credentials
3. Begin Phase 1 implementation with infrastructure setup
4. Follow the detailed timeline for systematic implementation
5. Execute comprehensive testing at each phase

The migration will position Cyphera Web as a leading Web3 payment platform with cutting-edge authentication and wallet management capabilities, providing users with a secure, efficient, and feature-rich experience.
