import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { MainSidebar } from '@/components/layout/main-sidebar';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { AlertCircle } from 'lucide-react';

export default async function DashboardPage() {
  // TODO: Implement Web3Auth user validation
  const accountName = 'Web3Auth User';
  const authenticated = false; // Will be true once Web3Auth is properly implemented

  return (
    <div className="flex h-screen bg-white dark:bg-neutral-900">
      <MainSidebar />
      <main className="flex-1 overflow-y-auto">
        <div className="container mx-auto p-8 space-y-6">
          {!authenticated && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>Web3Auth Migration In Progress</AlertTitle>
              <AlertDescription>
                We are currently migrating from Supabase to Web3Auth. Authentication features are temporarily limited.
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
                This is your dashboard. Web3Auth integration coming soon!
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
                      status: 'Web3Auth migration in progress',
                      message: 'User authentication will be handled by Web3Auth',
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
