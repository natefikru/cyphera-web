import { getSession } from '@auth0/nextjs-auth0';
import { redirect } from 'next/navigation';

export default async function SignUpPage() {
  const session = await getSession();
  if (!session) redirect('/api/auth/login');

  return (
    <main className="container max-w-6xl mx-auto px-4 py-8">
      <div className="max-w-2xl mx-auto">
        <h1 className="text-3xl font-bold mb-8">Complete Your Account Setup</h1>

        {/* Add your signup form components here */}
      </div>
    </main>
  );
}
