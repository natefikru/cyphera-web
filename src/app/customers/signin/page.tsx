'use client';

import { useState, useEffect } from 'react';
import { CustomerWeb3AuthLogin } from '@/components/auth/customer-web3auth-login';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

// Customer signin page content
function CustomerSignInContent() {
  const [isClient, setIsClient] = useState(false);

  // Client-side check to prevent SSR issues
  useEffect(() => {
    setIsClient(true);
  }, []);



  // Don't render anything on server-side
  if (!isClient) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-50 via-blue-50 to-cyan-50 dark:from-gray-900 dark:via-purple-900 dark:to-violet-900 flex items-center justify-center">
        <div className="flex flex-col items-center space-y-4">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600"></div>
          <p className="text-gray-600 dark:text-gray-400">Loading authentication...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-blue-50 to-cyan-50 dark:from-gray-900 dark:via-purple-900 dark:to-violet-900">
      <div className="container mx-auto px-4 py-12">
        <div className="max-w-md mx-auto">
          <Card className="shadow-2xl border-0 bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm">
            <CardHeader className="text-center pb-2">
              <div className="mx-auto mb-4 w-16 h-16 bg-gradient-to-r from-purple-600 to-blue-600 rounded-full flex items-center justify-center">
                <div className="w-8 h-8 bg-white rounded-full flex items-center justify-center">
                  <div className="w-4 h-4 bg-gradient-to-r from-purple-600 to-blue-600 rounded-full"></div>
                </div>
              </div>
              <CardTitle className="text-2xl font-bold bg-gradient-to-r from-purple-600 to-blue-600 bg-clip-text text-transparent">
                Welcome to Cyphera
              </CardTitle>
              <CardDescription className="text-gray-600 dark:text-gray-400">
                Sign in to access your customer portal
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-4">
              <CustomerWeb3AuthLogin 
                redirectTo="/customers/dashboard"
                autoConnect={true}
              />
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

export default function CustomerSignInPage() {
  return <CustomerSignInContent />;
} 