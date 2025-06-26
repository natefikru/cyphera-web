import { requireAuth } from '@/lib/auth/require-auth';
import { SettingsForm } from '@/components/settings/settings-form';
import { PageContainer } from '@/components/page-container';
import { PageHeader } from '@/components/page-header';
/**
 * Settings page component
 * Allows users to manage their account settings
 */
export default async function SettingsPage() {
  const user = await requireAuth();

  return (
    <PageContainer>
      <PageHeader title="Settings" description="Manage your account settings and preferences" />
      <div className="space-y-6">
        <SettingsForm user={user} />
      </div>
    </PageContainer>
  );
}
