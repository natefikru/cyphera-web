'use client';

import type { CypheraUser } from '@/lib/auth/session';
import { Suspense } from 'react';
import dynamic from 'next/dynamic';

// Dynamically import components to reduce initial bundle size
const PageHeader = dynamic(
  () => import('@/components/page-header').then((mod) => ({ default: mod.PageHeader })),
  {
    loading: () => <div className="h-12 w-full bg-muted animate-pulse rounded-md" />,
    ssr: false,
  }
);

const PageContainer = dynamic(
  () => import('@/components/page-container').then((mod) => ({ default: mod.PageContainer })),
  {
    loading: () => <div className="h-screen w-full bg-muted animate-pulse rounded-md" />,
    ssr: false,
  }
);

const SettingsForm = dynamic(
  () =>
    import('@/components/settings/settings-form').then((mod) => ({ default: mod.SettingsForm })),
  {
    loading: () => <div className="h-64 w-full bg-muted animate-pulse rounded-md" />,
    ssr: false,
  }
);

/**
 * Settings page component
 * Allows users to manage their account settings
 */
export default function SettingsPage() {
  // TODO: Get user data from session/Web3Auth instead of hardcoded data
  const cypheraUser: CypheraUser = {
    id: 'temp-user-id',
    email: 'temp@example.com',
    name: 'Web3Auth User',
    user_id: 'temp-user-id',
    account_id: 'temp-account-id',
    workspace_id: 'temp-workspace-id',
    finished_onboarding: false,
    email_verified: true,
    aud: 'authenticated',
  };

  return (
    <Suspense fallback={<div className="h-screen w-full bg-muted animate-pulse rounded-md" />}>
      <PageContainer>
        <Suspense fallback={<div className="h-12 w-full bg-muted animate-pulse rounded-md" />}>
          <PageHeader
            title="Settings"
            description="Manage your account settings and preferences."
          />
        </Suspense>
        <Suspense fallback={<div className="h-64 w-full bg-muted animate-pulse rounded-md" />}>
          <SettingsForm user={cypheraUser} />
        </Suspense>
      </PageContainer>
    </Suspense>
  );
}
