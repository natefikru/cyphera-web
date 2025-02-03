import { getSession } from '@auth0/nextjs-auth0';
import { redirect } from 'next/navigation';
import { CompanyRegistrationForm } from '@/components/auth/company-registration-form';
import { MainSidebar } from '@/components/layout/main-sidebar';

export default async function RegisterPage() {
  const session = await getSession();

  // Redirect to login if not authenticated
  if (!session) {
    redirect('/api/auth/login');
  }

  // Redirect to dashboard if registration is already completed
  if (session.user?.account_data?.account?.finished_onboarding) {
    redirect('/');
  }

  return (
    <div className="flex h-screen bg-white dark:bg-neutral-900">
      <MainSidebar />
      <main className="flex-1 overflow-y-auto">
        <div className="container mx-auto p-8">
          <div className="max-w-2xl mx-auto">
            <h1 className="text-3xl font-bold mb-4">Complete Your Registration</h1>
            <p className="text-muted-foreground mb-8">
              Please provide your company information to complete the registration process.
            </p>

            <CompanyRegistrationForm />
          </div>
        </div>
      </main>
    </div>
  );
}
