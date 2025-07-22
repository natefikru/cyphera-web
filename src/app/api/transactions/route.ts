import { NextRequest, NextResponse } from 'next/server';
import { getAPIContextFromSession } from '@/lib/api/server/server-api';
import { requireAuth } from '@/lib/auth/guards/require-auth';
import logger from '@/lib/core/logger/logger';
import { createCachedResponse, CACHE_CONFIGS, checkETag, notModifiedResponse } from '@/lib/cache/cache-headers';
import { withCache, generateCacheKey, CACHE_DURATIONS } from '@/lib/cache/api-cache';

/**
 * GET /api/transactions
 * Gets Cyphera transactions (subscription events) for the current account with pagination
 */
export async function GET(request: NextRequest) {
  try {
    await requireAuth();

    const { searchParams } = new URL(request.url);
    const page = searchParams.get('page') || undefined;
    const limit = searchParams.get('limit') || undefined;

    const { api, userContext } = await getAPIContextFromSession(request);
    
    // Generate cache key based on user and pagination
    const cacheKey = generateCacheKey(`transactions:${userContext.account_id}`, {
      page: page || 'default',
      limit: limit || 'default',
    });
    
    // Use server-side caching
    const result = await withCache(
      cacheKey,
      async () => {
        return await api.transactions.getTransactions(userContext, {
          page: page ? Number(page) : undefined,
          limit: limit ? Number(limit) : undefined,
        });
      },
      CACHE_DURATIONS.TRANSACTIONS
    );
    
    // Check ETag for client-side caching
    if (checkETag(request, result)) {
      return notModifiedResponse();
    }
    
    // Return cached response with appropriate headers
    return createCachedResponse(result, CACHE_CONFIGS.DYNAMIC);
  } catch (error) {
    if (error instanceof Error && error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }
    logger.error('Error getting transactions', { error });
    const message = error instanceof Error ? error.message : 'Failed to get transactions';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
