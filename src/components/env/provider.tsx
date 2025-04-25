import { createClient } from '@/lib/supabase/server';
import EnvConfigClient from './client';
import React from 'react';

// This is a server component (no "use client" directive)
export default async function EnvConfigProvider({ children }: { children: React.ReactNode }) {
  // Access environment variables securely on the server
  const supabase = createClient();

  // Get session data
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const isAuthenticated = !!user;

  // Log the specific environment variable on the server
  console.log('[Server Env] CIRCLE_APP_ID:', process.env.NEXT_PUBLIC_CIRCLE_APP_ID);

  // Access all environment variables securely
  // These can be either NEXT_PUBLIC_ prefixed or private variables
  const config = {
    // Supabase
    supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL || '',
    supabaseAnonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '',

    // Web3/Blockchain
    usdcContractAddress: process.env.NEXT_PUBLIC_USDC_CONTRACT_ADDRESS || '',
    delegateAddress: process.env.CYPHERA_DELEGATE_ADDRESS || '',

    // Circle
    circleAppId: process.env.NEXT_PUBLIC_CIRCLE_APP_ID || '',
    circleApiUrl: process.env.CIRCLE_API_URL || '',

    // Maps
    googleMapsApiKey: process.env.GOOGLE_MAPS_API_KEY || '',

    // API
    apiEndpoint: process.env.CYPHERA_API_BASE_URL || '',

    // Auth
    isAuthenticated,
  };

  return <EnvConfigClient config={config}>{children}</EnvConfigClient>;
}
