import { getSession } from '@auth0/nextjs-auth0';
import type { Session } from '@auth0/nextjs-auth0';
import { redirect } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { MainSidebar } from '@/components/layout/main-sidebar';

function formatSession(session: Session) {
  // Create a sanitized copy of the session
  const sanitizedSession = JSON.parse(JSON.stringify(session));

  // Remove sensitive fields
  if (sanitizedSession.idToken) delete sanitizedSession.idToken;
  if (sanitizedSession.accessToken) delete sanitizedSession.accessToken;
  if (sanitizedSession.refreshToken) delete sanitizedSession.refreshToken;

  return JSON.stringify(sanitizedSession, null, 2);
}

export default async function DashboardPage() {
  const session = await getSession();

  if (!session?.user) {
    redirect('/');
  }

  const accountName = session.user.account_data?.account?.name || 'User';

  return (
    <div className="flex h-screen bg-white dark:bg-neutral-900">
      <MainSidebar />
      <main className="flex-1 overflow-y-auto">
        <div className="container mx-auto p-8 space-y-6">
          <Card className="w-full max-w-4xl mx-auto">
            <CardHeader>
              <CardTitle className="text-3xl font-bold">Dashboard</CardTitle>
            </CardHeader>
            <CardContent>
              <h2 className="text-2xl font-semibold mb-6">Welcome, {accountName}! 👋</h2>
              <p className="text-muted-foreground">
                This is your dashboard. More features coming soon!
              </p>
            </CardContent>
          </Card>

          <Card className="w-full max-w-4xl mx-auto">
            <CardHeader>
              <CardTitle className="text-xl font-bold">Session Information</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="bg-slate-50 dark:bg-slate-900 rounded-lg p-4 overflow-x-auto">
                <pre className="text-sm whitespace-pre-wrap break-words">
                  {formatSession(session)}
                </pre>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
