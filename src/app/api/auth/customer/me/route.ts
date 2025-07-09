import { NextRequest, NextResponse } from 'next/server';
import { customerSessionStore } from '@/lib/auth/customer-session-store';

/**
 * GET /api/auth/customer/me
 * Check if the current customer has a valid session
 */
export async function GET(request: NextRequest) {
  try {
    // Get session ID from cookie
    const sessionId = request.cookies.get('cyphera-customer-session')?.value;
    
    if (!sessionId) {
      return NextResponse.json(
        { error: 'No customer session found' },
        { status: 401 }
      );
    }

    // Get session from store
    const session = customerSessionStore.getSession(sessionId);
    
    if (!session) {
      return NextResponse.json(
        { error: 'Invalid customer session' },
        { status: 401 }
      );
    }

    // Return session data (without sensitive information)
    return NextResponse.json({
      customer: {
        customer_id: session.customer_id,
        customer_name: session.customer_name,
        customer_email: session.customer_email,
        wallet_address: session.wallet_address,
        wallet_id: session.wallet_id,
        finished_onboarding: session.finished_onboarding ?? false, // Include onboarding status
        created_at: session.created_at,
      },
    });
  } catch (error) {
    console.error('Error checking customer session:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
} 