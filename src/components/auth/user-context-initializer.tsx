'use client';

import { useEffect } from 'react';
import { useUser } from '@/contexts/user-context';

interface UserWithIds {
  userId?: string;
  accountId?: string;
  workspaceId?: string;
}

export function UserContextInitializer({ user }: { user: UserWithIds }) {
  const { setIds } = useUser();

  useEffect(() => {
    if (user?.userId && user?.accountId && user?.workspaceId) {
      setIds(user.userId, user.accountId, user.workspaceId);
    }
  }, [user, setIds]);

  return null;
}
