'use client';

import { useRouter } from 'next/navigation';

export function SignOutButton() {
  const router = useRouter();

  const handleSignOut = async () => {
    try {
      const response = await fetch('/api/auth/logout');
      if (response.ok) {
        router.push('/');
      }
    } catch (error) {
      console.error('Failed to sign out:', error);
    }
  };

  return (
    <button
      onClick={handleSignOut}
      className="text-neutral-700 dark:text-neutral-200 text-sm hover:translate-x-1 transition duration-150"
    >
      Sign Out
    </button>
  );
}
