import { getAPIContext } from '@/lib/cyphera-api/server-api';
import { requireAuth } from '@/lib/auth/require-auth';
import type { AccountOnboardingRequest, AccountMessageResponse } from '@/types/account';
import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

/**
 * POST /api/accounts/onboard
 * Onboards a new user by updating their profile and marking onboarding as complete
 */
export async function POST(request: NextRequest) {
  try {
    const supabase = createClient();
    await requireAuth();

    const { api, userContext } = await getAPIContext();

    const body = (await request.json()) as AccountOnboardingRequest;

    const accountMessage: AccountMessageResponse = await api.accounts.onboardAccount(userContext, {
      ...body,
      finished_onboarding: true,
    });

    await supabase.auth.updateUser({
      data: {
        finished_onboarding: true,
      },
    });

    return NextResponse.json(accountMessage);
  } catch (error) {
    console.error('API Route Error - Onboard Account:', error);
    const message = error instanceof Error ? error.message : 'Failed to onboard account';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
