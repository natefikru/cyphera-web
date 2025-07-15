import { NextRequest, NextResponse } from 'next/server';
import { apiCache } from '@/lib/cache/api-cache';

/**
 * POST /api/cache/clear
 * Clear server-side API cache (typically called during logout)
 */
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export async function POST(_request: NextRequest) {
  try {
    console.log('🔄 Clearing server-side API cache...');

    // Clear the entire API cache
    apiCache.clear();

    console.log('✅ API cache cleared successfully');

    return NextResponse.json({
      success: true,
      message: 'API cache cleared successfully',
    });
  } catch (error) {
    console.error('❌ Failed to clear API cache:', error);

    const message = error instanceof Error ? error.message : 'Failed to clear API cache';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
