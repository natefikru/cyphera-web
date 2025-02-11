'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export function ProductsRefreshHandler() {
  const router = useRouter();

  useEffect(() => {
    // Force a refresh when the component mounts
    router.refresh();
  }, []); // Empty dependency array means this runs once on mount

  return null;
}
