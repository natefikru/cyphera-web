'use client';

import { Button } from '@/components/ui/button';

export function SignOutButton() {
  return (
    <Button variant="outline" onClick={() => (window.location.href = '/api/auth/logout')} size="sm">
      Sign Out
    </Button>
  );
}
