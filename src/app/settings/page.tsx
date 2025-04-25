import { requireAuth } from '@/lib/auth/require-auth';
import { PageHeader } from '@/components/page-header';
import { PageContainer } from '@/components/page-container';
import { SettingsForm } from '@/components/settings/settings-form';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import type { CypheraUser } from '@/types/supabase';
/**
 * Settings page component
 * Allows users to manage their account settings
 */
export default async function SettingsPage() {
  await requireAuth();
  const supabase = createClient();
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (!user || userError) {
    console.error('Settings page error: Could not retrieve user.', userError);
    redirect('/login');
  }

  const cypheraUser: CypheraUser = {
    ...user,
    user_id: user.user_metadata?.user_id,
    account_id: user.user_metadata?.account_id,
    workspace_id: user.user_metadata?.workspace_id,
    finished_onboarding: user.user_metadata?.finished_onboarding,
    email_verified: user.user_metadata?.email_verified,
  };

  return (
    <PageContainer>
      <PageHeader title="Settings" description="Manage your account settings and preferences." />
      <SettingsForm user={cypheraUser} />
    </PageContainer>
  );
}
