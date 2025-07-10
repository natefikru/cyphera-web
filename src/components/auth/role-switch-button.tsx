'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { UserIcon } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';

interface RoleSwitchButtonProps {
  currentRole: 'merchant' | 'customer';
  className?: string;
}

export function RoleSwitchButton({ currentRole, className = '' }: RoleSwitchButtonProps) {
  const [isSwitching, setIsSwitching] = useState(false);
  const router = useRouter();
  const { toast } = useToast();

  // Only show the button for merchants
  if (currentRole !== 'merchant') {
    return null;
  }

  const handleSwitchToCustomer = async () => {
    setIsSwitching(true);
    
    try {
      // Check if user has a customer session
      const customerResponse = await fetch('/api/auth/customer/me', {
        credentials: 'include',
      });
      
      if (customerResponse.ok) {
        // User is already signed in as customer, go to dashboard
        router.push('/customers/dashboard');
      } else {
        // User needs to sign in as customer
        router.push('/customers/signin');
      }
    } catch (error) {
      console.error('Error switching to customer:', error);
      toast({
        title: 'Error',
        description: 'Failed to switch to customer view. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setIsSwitching(false);
    }
  };

  return (
    <Button 
      variant="outline" 
      size="sm" 
      className={className}
      onClick={handleSwitchToCustomer}
      disabled={isSwitching}
    >
      <UserIcon className="h-4 w-4 mr-2" />
      {isSwitching ? 'Switching...' : 'Switch to Customer'}
    </Button>
  );
} 