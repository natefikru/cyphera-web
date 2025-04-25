import { createClient } from '@/lib/supabase/server';
import { NextResponse } from 'next/server';

export async function GET(request: Request) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get('code');

  if (code) {
    const supabase = createClient();

    try {
      const {
        data: { session, user },
        error,
      } = await supabase.auth.exchangeCodeForSession(code);

      if (error) throw error;
      if (!session || !user) throw new Error('No session or user returned');

      const { data: userData, error: userError } = await supabase.auth.getUser();
      if (userError) throw userError;

      if (!userData || !userData.user || !userData.user.aud) {
        return NextResponse.redirect(new URL('/onboarding', request.url));
      }

      return NextResponse.redirect(new URL('/dashboard', request.url));
    } catch (error) {
      console.error('Auth callback error:', error);
      return NextResponse.redirect(new URL('/', request.url));
    }
  }

  console.warn('Auth callback called without a code parameter.');
  return NextResponse.redirect(new URL('/', request.url));
}
