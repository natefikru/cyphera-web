import { redirect } from 'next/navigation';
import { getServerSession } from '@/lib/session';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { MainSidebar } from '@/components/layout/main-sidebar';

export default async function DashboardPage() {
  const session = await getServerSession();

  if (!session?.user) {
    redirect('/');
  }

  const accountName = session.user.account_data?.account?.business_name || 'User';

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
                  {JSON.stringify(
                    {
                      user: {
                        id: session.user.id,
                        email: session.user.email,
                        user_id: session.user.account_data.user.id,
                        account_id: session.user.account_data.account.id,
                        workspace_id: session.user.account_data.workspaces[0].id,
                        account_data: session.user.account_data,
                      },
                    },
                    null,
                    2
                  )}
                </pre>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
