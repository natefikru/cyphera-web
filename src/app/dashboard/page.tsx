import { redirect } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { MainSidebar } from '@/components/layout/main-sidebar';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { AlertCircle } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';

export default async function DashboardPage() {
  const supabase = createClient();
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();
  if (!user || userError) {
    redirect('/');
  }

  const accountName = user.user_metadata?.full_name || user.email || 'User';
  const authenticated = !!user.aud;

  return (
    <div className="flex h-screen bg-white dark:bg-neutral-900">
      <MainSidebar />
      <main className="flex-1 overflow-y-auto">
        <div className="container mx-auto p-8 space-y-6">
          {!authenticated && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>Account Setup Required</AlertTitle>
              <AlertDescription>
                We were unable to complete your account setup. Please try refreshing the page. If
                the problem persists, please contact support.
              </AlertDescription>
            </Alert>
          )}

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
                        id: user.id,
                        email: user.email,
                        ...(authenticated
                          ? {
                              user_id: user.user_metadata?.user_id,
                              account_id: user.user_metadata?.account_id,
                              workspace_id: user.user_metadata?.workspace_id,
                            }
                          : {
                              status: 'Account setup incomplete',
                            }),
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
