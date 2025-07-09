import { NextRequest, NextResponse } from 'next/server';
import { PublicAPI } from '@/services/cyphera-api/public';
import { customerSessionStore } from '@/lib/auth/customer-session-store';

/**
 * PUT /api/customers/[customerId]
 * Update customer details including onboarding status
 */
export async function PUT(
  request: NextRequest,
  { params }: { params: { customerId: string } }
) {
  try {
    const customerId = params.customerId;
    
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

    // Verify the customer ID matches the session
    if (session.customer_id !== customerId) {
      return NextResponse.json(
        { error: 'Unauthorized to update this customer' },
        { status: 403 }
      );
    }

    // Parse request body
    const updateData = await request.json();
    
    console.log('🚀 Updating customer:', {
      customerId,
      updateData,
      sessionEmail: session.customer_email,
    });

    try {
      // For now, we'll skip the backend API call and just update the session
      // In a real implementation, you would call the backend API here
      console.log('🚀 Updating customer (mock implementation):', {
        customerId,
        updateData,
        sessionEmail: session.customer_email,
      });
      
      // Create mock response
      const mockResponse = {
        id: customerId,
        object: 'customer',
        email: session.customer_email,
        name: updateData.name || session.customer_name,
        phone: updateData.phone,
        description: updateData.description,
        finished_onboarding: updateData.finished_onboarding ?? session.finished_onboarding ?? false,
        updated_at: Math.floor(Date.now() / 1000),
      };
      
      // Update session with new data
      const sessionUpdates: any = {};
      if (updateData.finished_onboarding !== undefined) {
        sessionUpdates.finished_onboarding = updateData.finished_onboarding;
      }
      if (updateData.name) {
        sessionUpdates.customer_name = updateData.name;
      }
      
      if (Object.keys(sessionUpdates).length > 0) {
        const updateSuccess = customerSessionStore.updateSession(sessionId, sessionUpdates);
        
        if (updateSuccess) {
          console.log('✅ Updated customer session:', {
            sessionId: sessionId.substring(0, 20) + '...',
            updates: sessionUpdates,
          });
        } else {
          console.warn('⚠️ Failed to update customer session');
        }
      }
      
      console.log('✅ Mock customer update response:', mockResponse);
      return NextResponse.json(mockResponse);
      
    } catch (backendError) {
      console.error('❌ Customer update failed:', backendError);
      return NextResponse.json(
        { error: 'Failed to update customer' },
        { status: 500 }
      );
    }

  } catch (error) {
    console.error('❌ Customer update API error:', error);
    const message = error instanceof Error ? error.message : 'Failed to update customer';
    return NextResponse.json(
      { error: message },
      { status: 500 }
    );
  }
}
