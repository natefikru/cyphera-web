'use client';

import { useState, useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { CustomerSidebar } from '@/components/public/customer-sidebar';
import { CustomerHeader } from '@/components/public/customer-header';
import { Web3Provider } from '@/components/providers/web3-provider';

// Customer authentication wrapper component
function CustomerAuthWrapper({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Get page title based on pathname
  const getPageTitle = () => {
    switch (pathname) {
      case '/customers/dashboard':
        return { title: 'Dashboard', subtitle: 'Overview of your account and subscriptions' };
      case '/customers/wallet':
        return { title: 'My Wallet', subtitle: 'Manage your crypto wallet and transactions' };
      case '/customers/subscriptions':
        return { title: 'Subscriptions', subtitle: 'Manage your active subscriptions' };
      case '/customers/settings':
        return { title: 'Settings', subtitle: 'Update your account preferences' };
      default:
        return { title: 'Customer Portal', subtitle: 'Welcome to your customer portal' };
    }
  };

  // Skip authentication check for public customer routes
  const isPublicRoute = pathname === '/customers/signin';

  useEffect(() => {
    // If this is a public route, skip authentication check
    if (isPublicRoute) {
      setIsAuthenticated(true); // Allow rendering without auth check
      setIsLoading(false);
      return;
    }

    async function checkCustomerAuth() {
      try {
        const response = await fetch('/api/auth/customer/me', {
          method: 'GET',
          credentials: 'include',
        });
        
        if (response.ok) {
          const customerData = await response.json();
          setIsAuthenticated(!!customerData?.customer);
          console.log('✅ Customer authenticated:', !!customerData?.customer);
        } else {
          console.log('❌ Customer not authenticated, redirecting to signin');
          setIsAuthenticated(false);
          router.push('/customers/signin');
          return;
        }
      } catch (error) {
        console.error('❌ Customer auth check failed:', error);
        setIsAuthenticated(false);
        router.push('/customers/signin');
        return;
      } finally {
        setIsLoading(false);
      }
    }

    checkCustomerAuth();
  }, [router, isPublicRoute, pathname]);

  // Show loading state while checking authentication
  if (isLoading || isAuthenticated === null) {
    return (
      <div className="min-h-screen bg-neutral-50 dark:bg-neutral-900 flex items-center justify-center">
        <div className="flex flex-col items-center space-y-4">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600"></div>
          <p className="text-gray-600 dark:text-gray-400">Checking authentication...</p>
        </div>
      </div>
    );
  }

  // Don't render anything if not authenticated (redirect is happening)
  if (!isAuthenticated && !isPublicRoute) {
    return null;
  }

  // For public routes (like signin), render without sidebar
  if (isPublicRoute) {
    return (
      <div className="min-h-screen bg-neutral-50 dark:bg-neutral-900">
        <main className="flex-1">
          {children}
        </main>
      </div>
    );
  }

  // Render the authenticated customer layout with sidebar
  const { title, subtitle } = getPageTitle();
  
  return (
    <div className="flex h-screen bg-neutral-50 dark:bg-neutral-900 overflow-hidden">
      <CustomerSidebar />
      <div className="flex-1 flex flex-col min-w-0">
        <CustomerHeader title={title} subtitle={subtitle} />
        <main className="flex-1 overflow-y-auto">
          {children}
        </main>
      </div>
    </div>
  );
}

export default function CustomersLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Web3Provider>
      <CustomerAuthWrapper>
        {children}
      </CustomerAuthWrapper>
    </Web3Provider>
  );
} 