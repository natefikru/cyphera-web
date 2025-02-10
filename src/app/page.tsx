import { AuthForm } from '@/components/auth/auth-form';

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center py-2">
      <div className="w-full max-w-md space-y-8">
        <AuthForm />
      </div>
    </div>
  );
}
