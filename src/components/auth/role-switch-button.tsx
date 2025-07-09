'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuTrigger,
  DropdownMenuSeparator,
  DropdownMenuLabel,
} from '@/components/ui/dropdown-menu';
import { Badge } from '@/components/ui/badge';
import { UserIcon, Store, ChevronDown, ArrowRight } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';

interface RoleStatus {
  type: 'merchant' | 'customer';
  isAuthenticated: boolean;
  isOnboarded: boolean;
  email?: string;
  name?: string;
}

interface RoleSwitchButtonProps {
  currentRole: 'merchant' | 'customer';
  className?: string;
}

export function RoleSwitchButton({ currentRole, className = '' }: RoleSwitchButtonProps) {
  const [roles, setRoles] = useState<{
    merchant: RoleStatus;
    customer: RoleStatus;
  }>({
    merchant: { type: 'merchant', isAuthenticated: false, isOnboarded: false },
    customer: { type: 'customer', isAuthenticated: false, isOnboarded: false },
  });
  const [isLoading, setIsLoading] = useState(true);
  const [isSwitching, setIsSwitching] = useState(false);
  
  const router = useRouter();
  const { toast } = useToast();

  // Check authentication status for both roles
  useEffect(() => {
    async function checkRoleStatus() {
      setIsLoading(true);
      
      try {
        // Check merchant session
        const merchantResponse = await fetch('/api/auth/me', {
          credentials: 'include',
        });
        
        let merchantRole: RoleStatus = { type: 'merchant', isAuthenticated: false, isOnboarded: false };
        if (merchantResponse.ok) {
          const merchantData = await merchantResponse.json();
          merchantRole = {
            type: 'merchant',
            isAuthenticated: true,
            isOnboarded: merchantData.account?.finished_onboarding || false,
            email: merchantData.user?.email,
            name: merchantData.user?.name,
          };
        }

        // Check customer session
        const customerResponse = await fetch('/api/auth/customer/me', {
          credentials: 'include',
        });
        
        let customerRole: RoleStatus = { type: 'customer', isAuthenticated: false, isOnboarded: false };
        if (customerResponse.ok) {
          const customerData = await customerResponse.json();
          customerRole = {
            type: 'customer',
            isAuthenticated: true,
            isOnboarded: customerData.customer?.finished_onboarding || false,
            email: customerData.customer?.customer_email,
            name: customerData.customer?.customer_name,
          };
        }

        setRoles({
          merchant: merchantRole,
          customer: customerRole,
        });
      } catch (error) {
        console.error('Error checking role status:', error);
      } finally {
        setIsLoading(false);
      }
    }

    checkRoleStatus();
  }, []);

  const handleRoleSwitch = async (targetRole: 'merchant' | 'customer') => {
    if (targetRole === currentRole) return;
    
    setIsSwitching(true);
    
    try {
      const role = roles[targetRole];
      
      if (!role.isAuthenticated) {
        // Redirect to signin for the target role
        const signinUrl = targetRole === 'merchant' ? '/merchants/signin' : '/customers/signin';
        router.push(signinUrl);
        return;
      }

      // Only check onboarding for merchants, skip for customers
      if (targetRole === 'merchant' && !role.isOnboarded) {
        // Redirect to onboarding for merchant
        router.push('/merchants/onboarding');
        return;
      }

      // User is authenticated (and onboarded if merchant), redirect to dashboard
      const dashboardUrl = targetRole === 'merchant' ? '/merchants/dashboard' : '/customers/dashboard';
      router.push(dashboardUrl);
      
    } catch (error) {
      console.error('Error switching roles:', error);
      toast({
        title: 'Error',
        description: 'Failed to switch roles. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setIsSwitching(false);
    }
  };

  const getRoleStatus = (role: RoleStatus) => {
    if (!role.isAuthenticated) {
      return { status: 'Sign In', color: 'secondary' as const };
    }
    // Only show onboarding status for merchants
    if (role.type === 'merchant' && !role.isOnboarded) {
      return { status: 'Setup', color: 'destructive' as const };
    }
    return { status: 'Ready', color: 'default' as const };
  };

  const otherRole = currentRole === 'merchant' ? 'customer' : 'merchant';
  const otherRoleData = roles[otherRole];
  const otherRoleStatus = getRoleStatus(otherRoleData);

  if (isLoading) {
    return (
      <Button variant="outline" size="sm" disabled className={className}>
        <ChevronDown className="h-4 w-4 mr-1" />
        Loading...
      </Button>
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm" className={`${className} min-w-fit`} disabled={isSwitching}>
          {currentRole === 'merchant' ? (
            <Store className="h-4 w-4 mr-1" />
          ) : (
            <UserIcon className="h-4 w-4 mr-1" />
          )}
          {currentRole === 'merchant' ? 'Merchant' : 'Customer'}
          <ChevronDown className="h-4 w-4 ml-1" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuLabel>Switch Role</DropdownMenuLabel>
        <DropdownMenuSeparator />
        
        {/* Current Role */}
        <DropdownMenuItem disabled>
          <div className="flex items-center justify-between w-full">
            <div className="flex items-center">
              {currentRole === 'merchant' ? (
                <Store className="h-4 w-4 mr-2 text-blue-600" />
              ) : (
                <UserIcon className="h-4 w-4 mr-2 text-purple-600" />
              )}
              <span className="font-medium">
                {currentRole === 'merchant' ? 'Merchant' : 'Customer'}
              </span>
            </div>
            <Badge variant="default" className="text-xs">Current</Badge>
          </div>
        </DropdownMenuItem>
        
        {/* Other Role */}
        <DropdownMenuItem 
          onClick={() => handleRoleSwitch(otherRole)}
          disabled={isSwitching}
        >
          <div className="flex items-center justify-between w-full">
            <div className="flex items-center">
              {otherRole === 'merchant' ? (
                <Store className="h-4 w-4 mr-2 text-blue-600" />
              ) : (
                <UserIcon className="h-4 w-4 mr-2 text-purple-600" />
              )}
              <div className="flex flex-col">
                <span className="font-medium">
                  {otherRole === 'merchant' ? 'Merchant' : 'Customer'}
                </span>
                {otherRoleData.isAuthenticated && otherRoleData.email && (
                  <span className="text-xs text-gray-500 truncate max-w-[150px]">
                    {otherRoleData.email}
                  </span>
                )}
              </div>
            </div>
            <div className="flex items-center space-x-1">
              <Badge variant={otherRoleStatus.color} className="text-xs">
                {otherRoleStatus.status}
              </Badge>
              <ArrowRight className="h-3 w-3" />
            </div>
          </div>
        </DropdownMenuItem>
        
        <DropdownMenuSeparator />
        
        <DropdownMenuItem onClick={() => router.push('/')}>
          <div className="flex items-center">
            <ArrowRight className="h-4 w-4 mr-2" />
            <span>Role Selection</span>
          </div>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
} 