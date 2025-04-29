'use client';

import { useEffect, useState } from 'react';
import { createClientComponentClient } from '@supabase/auth-helpers-nextjs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/use-toast';
import { Loader2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { AuthError } from '@supabase/supabase-js';

export default function VerifyEmailPage() {
  const [isLoading, setIsLoading] = useState(false);
  const [email, setEmail] = useState<string | null>(null);
  const [isInitializing, setIsInitializing] = useState(true);
  const supabase = createClientComponentClient();
  const { toast } = useToast();
  const router = useRouter();

  useEffect(() => {
    const checkSession = async () => {
      try {
        const {
          data: { user },
          error: userError,
        } = await supabase.auth.getUser();

        if (userError) {
          console.error('Session error:', userError);
          return;
        }

        if (user) {
          // Check if email is already verified
          if (user.user_metadata?.email_verified) {
            router.push('/dashboard');
            return;
          }

          // If we have a user in the session, use their email
          if (user.email) {
            setEmail(user.email);
            setIsInitializing(false);
            return;
          }
        }

        // Fallback to localStorage if no session email
        const storedEmail = localStorage.getItem('verificationEmail');

        if (storedEmail) {
          setEmail(storedEmail);
        } else {
          toast({
            title: 'Error',
            description: 'Unable to find your email address. Please try signing in again.',
            variant: 'destructive',
          });
          router.push('/');
        }
      } catch (error) {
        toast({
          title: 'Error',
          description: 'Unable to verify your session. Please try signing in again. ' + error,
          variant: 'destructive',
        });
        router.push('/');
      } finally {
        setIsInitializing(false);
      }
    };

    checkSession();
  }, [supabase.auth, toast, router]);

  const handleResendEmail = async () => {
    if (!email) {
      toast({
        title: 'Error',
        description: 'No email address found. Please try signing in again.',
        variant: 'destructive',
      });
      router.push('/');
      return;
    }

    setIsLoading(true);
    try {
      const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';
      const { error } = await supabase.auth.resend({
        type: 'signup',
        email,
        options: {
          emailRedirectTo: `${siteUrl}/auth/callback`,
        },
      });

      if (error) throw error;

      toast({
        title: 'Verification Email Sent',
        description: 'Please check your inbox for the verification link.',
      });
    } catch (error) {
      console.error('Error resending email:', error);
      if (error instanceof AuthError) {
        if (error.message === 'Session expired') {
          toast({
            title: 'Session Expired',
            description: 'Your session has expired. Please sign in again.',
            variant: 'destructive',
          });
          router.push('/');
        } else {
          toast({
            title: 'Error',
            description: error.message || 'Failed to send verification email. Please try again.',
            variant: 'destructive',
          });
        }
      } else {
        toast({
          title: 'Error',
          description: 'Failed to send verification email. Please try again.',
          variant: 'destructive',
        });
      }
    } finally {
      setIsLoading(false);
    }
  };

  if (isInitializing) {
    return (
      <div className="flex min-h-screen items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardContent className="flex items-center justify-center py-8">
            <Loader2 className="h-8 w-8 animate-spin" />
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>Verify Your Email</CardTitle>
          <CardDescription>
            {email ? (
              <>
                We&apos;ve sent a verification email to {email}. Please check your inbox and click
                the verification link to continue.
              </>
            ) : (
              <>Unable to find your email address. Please try signing in again.</>
            )}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Didn&apos;t receive the email? Check your spam folder or click below to resend.
          </p>
          <Button onClick={handleResendEmail} disabled={isLoading || !email} className="w-full">
            {isLoading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Sending...
              </>
            ) : (
              'Resend Verification Email'
            )}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
