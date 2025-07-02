'use client';

import { PageHeader } from '@/components/page-header';
import { PageContainer } from '@/components/page-container';
import { SettingsForm } from '@/components/settings/settings-form';
import type { CypheraUser } from '@/lib/auth/session';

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
    <PageContainer>
      <PageHeader title="Settings" description="Manage your account settings and preferences." />
      <SettingsForm user={cypheraUser} />
    </PageContainer>
  );
}
