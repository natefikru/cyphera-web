import { createClient } from '@/lib/supabase/server';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';

export async function GET(request: Request) {
  const cookieStore = cookies();
  const supabase = createClient();

  // Perform the sign out
  await supabase.auth.signOut();

  // Clear all cookies
  for (const cookie of cookieStore.getAll()) {
    cookieStore.delete(cookie.name);
  }

  // Get the base URL from the request
  const baseURL = new URL(request.url).origin;

  // Redirect to the root page
  return NextResponse.redirect(new URL('/', baseURL));
}
