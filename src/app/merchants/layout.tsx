'use client';

import { useState, useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { MainSidebar } from '@/components/layout/main-sidebar';
import { RoleSwitchButton } from '@/components/auth/role-switch-button';

// Merchant authentication wrapper component
function MerchantAuthWrapper({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Get page title based on pathname
  const getPageTitle = () => {
    switch (pathname) {
      case '/merchants/dashboard':
        return { title: 'Dashboard', subtitle: 'Overview of your business and subscriptions' };
      case '/merchants/products':
        return { title: 'Products', subtitle: 'Manage your subscription products' };
      case '/merchants/subscriptions':
        return { title: 'Subscriptions', subtitle: 'View and manage customer subscriptions' };
      case '/merchants/transactions':
        return { title: 'Transactions', subtitle: 'View payment history and transaction details' };
      case '/merchants/wallets':
        return { title: 'Wallets', subtitle: 'Manage your crypto wallets and balances' };
      case '/merchants/settings':
        return { title: 'Settings', subtitle: 'Update your business settings and preferences' };
      case '/merchants/onboarding':
        return { title: 'Onboarding', subtitle: 'Complete your merchant setup' };
      case '/merchants/customers':
        return { title: 'Customers', subtitle: 'Manage your customers and their subscriptions' };
      default:
        return { title: 'Merchant Portal', subtitle: 'Welcome to your merchant portal' };
    }
  };

  // Skip authentication check for public merchant routes
  const isPublicRoute = pathname === '/merchants/signin';

  useEffect(() => {
    if (isPublicRoute) {
      setIsAuthenticated(true);
      setIsLoading(false);
      return;
    }

    async function checkAuth() {
      try {
        const response = await fetch('/api/auth/me', {
          credentials: 'include',
        });
        
        if (response.ok) {
          const data = await response.json();
          setIsAuthenticated(!!data.user);
        } else {
          console.log('❌ No valid merchant session, redirecting to signin');
          setIsAuthenticated(false);
          router.push('/merchants/signin');
        }
      } catch (error) {
        console.error('❌ Auth check failed:', error);
        setIsAuthenticated(false);
        router.push('/merchants/signin');
      } finally {
        setIsLoading(false);
      }
    }

    checkAuth();
  }, [pathname, router, isPublicRoute]);

  // Show loading state
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-neutral-50 dark:bg-neutral-900">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading merchant portal...</p>
        </div>
      </div>
    );
  }

  // Show signin page for public routes
  if (isPublicRoute) {
    return (
      <div className="min-h-screen bg-neutral-50 dark:bg-neutral-900">
        {children}
      </div>
    );
  }

  // Show authenticated layout
  if (isAuthenticated) {
    const { title, subtitle } = getPageTitle();
    
    return (
      <div className="min-h-screen bg-neutral-50 dark:bg-neutral-900 flex">
        <MainSidebar />
        <main className="flex-1 ml-0 lg:ml-16 pt-14 md:pt-0">
          <div className="p-4 lg:p-6 max-w-7xl mx-auto">
            <div className="mb-6">
              <div className="flex items-center justify-between">
                <div className="text-center flex-1">
                  <h1 className="text-2xl lg:text-3xl font-bold text-gray-900 dark:text-white">{title}</h1>
                  <p className="text-gray-600 dark:text-gray-400 mt-1">{subtitle}</p>
                </div>
                <div className="flex items-center space-x-4">
                  <RoleSwitchButton currentRole="merchant" />
                </div>
              </div>
            </div>
            <div className="w-full">
              {children}
            </div>
          </div>
        </main>
      </div>
    );
  }

  // This should not be reached due to redirects above
  return null;
}

export default function MerchantsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <MerchantAuthWrapper>
      {children}
    </MerchantAuthWrapper>
  );
} 