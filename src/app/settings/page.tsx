import { redirect } from 'next/navigation';
import { getServerSession } from '@/lib/session';
import { PageHeader } from '@/components/page-header';
import { PageContainer } from '@/components/page-container';
import { SettingsForm } from '@/components/settings/settings-form';

/**
 * Settings page component
 * Allows users to manage their account settings
 */
export default async function SettingsPage() {
  const session = await getServerSession();
  if (!session) {
    redirect('/login');
  }

  return (
    <PageContainer>
      <PageHeader title="Settings" description="Manage your account settings and preferences." />
      <SettingsForm user={session.user} />
    </PageContainer>
  );
}
