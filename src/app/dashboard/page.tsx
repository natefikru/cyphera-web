import { getSession } from '@auth0/nextjs-auth0';
import { redirect } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { SignOutButton } from '@/components/auth/sign-out-button';

export default async function DashboardPage() {
  const session = await getSession();

  if (!session?.user) {
    redirect('/');
  }

  const accountName = session.user.account_data?.account?.name || 'User';

  return (
    <div className="container mx-auto p-8">
      <Card className="w-full max-w-4xl mx-auto">
        <CardHeader className="relative">
          <div className="absolute right-6 top-6">
            <SignOutButton />
          </div>
          <CardTitle className="text-3xl font-bold">Dashboard</CardTitle>
        </CardHeader>
        <CardContent>
          <h2 className="text-2xl font-semibold mb-6">Welcome, {accountName}! 👋</h2>
          <p className="text-muted-foreground">
            This is your dashboard. More features coming soon!
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
