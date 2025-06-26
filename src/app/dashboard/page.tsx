'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { MainSidebar } from '@/components/layout/main-sidebar';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { AlertCircle } from 'lucide-react';
import { useWeb3AuthConnect, useWeb3AuthUser } from '@web3auth/modal/react';
import { Web3AuthStatus } from '@/components/auth/web3auth-status';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function DashboardPage() {
  const { isConnected, loading: connectLoading } = useWeb3AuthConnect();
  const { userInfo: user } = useWeb3AuthUser();
  const isLoading = connectLoading;
  const router = useRouter();

  useEffect(() => {
    if (!isLoading && !isConnected) {
      router.push('/');
    }
  }, [isConnected, isLoading, router]);

  if (isLoading) {
    return (
      <div className="flex h-screen bg-white dark:bg-neutral-900">
        <MainSidebar />
        <main className="flex-1 overflow-y-auto">
          <div className="container mx-auto p-8 space-y-6">
            <div className="flex items-center justify-center h-64">
              <div className="flex items-center space-x-2">
                <AlertCircle className="h-4 w-4 animate-spin" />
                <span>Loading dashboard...</span>
              </div>
            </div>
          </div>
        </main>
      </div>
    );
  }

  if (!isConnected) {
    return null; // Will redirect to home
  }

  const accountName = user?.name || user?.email || 'Web3Auth User';
  const authenticated = isConnected;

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

          {/* Web3Auth Status Component */}
          <div className="w-full max-w-4xl mx-auto">
            <Web3AuthStatus />
          </div>

          <Card className="w-full max-w-4xl mx-auto">
            <CardHeader>
              <CardTitle className="text-xl font-bold">Web3Auth User Information</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="bg-slate-50 dark:bg-slate-900 rounded-lg p-4 overflow-x-auto">
                <pre className="text-sm whitespace-pre-wrap break-words">
                  {JSON.stringify(
                    {
                      user: user || null,
                      authenticated,
                      timestamp: new Date().toISOString(),
                      status: authenticated ? 'Connected to Web3Auth' : 'Not connected',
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
