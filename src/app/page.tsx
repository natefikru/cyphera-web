import { getSession } from '@auth0/nextjs-auth0';
import { LoginButton } from '@/components/auth/login-button';

export default async function Home() {
  const session = await getSession();
  const user = session?.user;

  if (user) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center p-4 bg-white">
        <div className="w-full max-w-md p-8 bg-white rounded-2xl shadow-lg">
          <h1 className="text-4xl font-bold text-center mb-4">Welcome back!</h1>
          <p className="text-gray-600 text-center text-lg mb-8">
            You are signed in as {user.name || 'User'}
          </p>
          <a
            href="/api/auth/logout"
            className="w-full bg-red-500 text-white py-3 px-4 rounded-lg text-center block hover:bg-red-600 transition-colors"
          >
            Sign Out
          </a>
        </div>
      </main>
    );
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-4 bg-white">
      <div className="w-full max-w-md p-8 bg-white rounded-2xl shadow-lg">
        <h1 className="text-4xl font-bold text-center mb-4">Welcome to Cyphera</h1>
        <p className="text-gray-600 text-center text-lg mb-8">
          Sign in or create an account to continue
        </p>

        <LoginButton />

        <p className="mt-8 text-gray-600 text-center text-sm">
          By continuing, you agree to our{' '}
          <a href="/terms" className="text-[#6366F1] hover:underline">
            Terms of Service
          </a>{' '}
          and{' '}
          <a href="/privacy" className="text-[#6366F1] hover:underline">
            Privacy Policy
          </a>
        </p>
      </div>
    </main>
  );
}
