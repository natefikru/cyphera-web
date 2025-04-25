'use client';

import { createBrowserClient } from '@supabase/ssr';
import { useEnvConfig } from '@/components/env/client';

/**
 * Hook to create a Supabase browser client with environment configuration
 */
export function useSupabaseBrowserClient() {
  const envConfig = useEnvConfig();

  return createBrowserClient(envConfig.supabaseUrl, envConfig.supabaseAnonKey);
}
