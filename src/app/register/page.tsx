import { getSession } from '@auth0/nextjs-auth0';
import { redirect } from 'next/navigation';
import { CompanyRegistrationForm } from '@/components/auth/company-registration-form';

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
    <main className="container max-w-6xl mx-auto px-4 py-8">
      <div className="max-w-2xl mx-auto">
        <h1 className="text-3xl font-bold mb-4">Complete Your Registration</h1>
        <p className="text-muted-foreground mb-8">
          Please provide your company information to complete the registration process.
        </p>

        <CompanyRegistrationForm />
      </div>
    </main>
  );
}
