'use client';

import { useMemo } from 'react';
import { createBaseConfig } from '../config';

/**
 * Hook that creates a Wagmi config with environment variables
 */
export function useWeb3Config() {
  // Use memoization to avoid recreating the config on every render
  return useMemo(() => {
    // createBaseConfig now reads the proxy URL directly
    return createBaseConfig();
  }, []); // No dependencies needed
}
