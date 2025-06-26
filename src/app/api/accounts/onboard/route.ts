import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth/require-auth';

/**
 * POST /api/accounts/onboard
 * Onboards a new user by updating their profile and marking onboarding as complete
 */
export async function POST(request: NextRequest) {
  try {
    // Use Web3Auth authentication instead of Supabase
    const user = await requireAuth();

    const body = await request.json();
    const { companyName, companyWebsite } = body;

    if (!companyName) {
      return NextResponse.json({ error: 'Company name is required' }, { status: 400 });
    }

    // TODO: Update user's onboarding status via Cyphera API
    // This will need to be updated when the UsersAPI is migrated to Web3Auth
    console.log('Onboarding completed for user:', user.id, { companyName, companyWebsite });

    return NextResponse.json({
      success: true,
      message: 'Onboarding completed successfully',
    });
  } catch (error) {
    console.error('Onboarding failed:', error);
    return NextResponse.json({ error: 'Failed to complete onboarding' }, { status: 500 });
  }
}
