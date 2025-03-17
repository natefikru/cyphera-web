import { getAPI } from '@/lib/api-instance';
import { requireAuth } from '@/lib/session';
import type { AccountOnboardingRequest } from '@/types/api';
import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase-server';

/**
 * POST /api/accounts/onboard
 * Onboards a new user by updating their profile and marking onboarding as complete
 */
export async function POST(request: NextRequest) {
  try {
    const supabase = createClient();
    await requireAuth();
    const body = await request.json() as AccountOnboardingRequest;
    const api = await getAPI();
    const accountMessage = await api.accounts.onboardAccount({ ...body, finished_onboarding: true });

    await supabase.auth.updateUser({
      data: {
        finished_onboarding: true,
      },
    });

    return NextResponse.json(accountMessage);
  } catch (error) {
    console.error('API Route Error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to onboard account' },
    );
  }
}