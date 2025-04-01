import { createServerClient, type CookieOptions } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';

export async function GET(request: Request) {
  const cookieStore = cookies();
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get('code');

  if (code) {
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          get(name: string) {
            return cookieStore.get(name)?.value;
          },
          set(name: string, value: string, options: CookieOptions) {
            cookieStore.set({ name, value, ...options });
          },
          remove(name: string, options: CookieOptions) {
            cookieStore.set({ name, value: '', ...options });
          },
        },
      }
    );

    try {
      // Exchange the code for a session
      const { data: { session, user }, error } = await supabase.auth.exchangeCodeForSession(code);
      
      if (error) throw error;
      if (!session || !user) throw new Error('No session or user returned');

      // Get the latest session to ensure it's active
      const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
      if (sessionError) throw sessionError;
      if (!sessionData.session) throw new Error('Session not established');

      // Check if user has completed onboarding
      const metadata = user.user_metadata || {};
      const accountData = metadata.account_data;

      if (!accountData || !accountData.account?.finished_onboarding) {
        return NextResponse.redirect(new URL('/onboarding', request.url));
      }

      return NextResponse.redirect(new URL('/dashboard', request.url));
    } catch (error) {
      console.error('Auth callback error:', error);
      return NextResponse.redirect(new URL('/', request.url));
    }
  }

  // Return to home page if no code is present
  return NextResponse.redirect(new URL('/', request.url));
}
