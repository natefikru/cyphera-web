import { getAPIContextFromSession } from '@/lib/api/server/server-api';
import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth/guards/require-auth';
import logger from '@/lib/core/logger/logger';
import { createCachedResponse, CACHE_CONFIGS, checkETag, notModifiedResponse } from '@/lib/cache/cache-headers';
import { withCache, generateCacheKey, CACHE_DURATIONS } from '@/lib/cache/api-cache';

/**
 * GET /api/wallets
 * Gets all wallets for the current account
 */
export async function GET(request: NextRequest) {
  try {
    await requireAuth();
    const { api, userContext } = await getAPIContextFromSession(request);
    
    // Generate cache key based on user
    const cacheKey = generateCacheKey(`wallets:${userContext.account_id}`);
    
    // Use server-side caching
    const wallets = await withCache(
      cacheKey,
      async () => {
        return await api.wallets.listWallets(userContext);
      },
      CACHE_DURATIONS.WALLETS
    );
    
    // Check ETag for client-side caching
    if (checkETag(request, wallets)) {
      return notModifiedResponse();
    }
    
    // Return cached response with appropriate headers
    return createCachedResponse(wallets, CACHE_CONFIGS.USER_DATA);
  } catch (error) {
    logger.error('Error fetching wallets', { error });
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'An unknown error occurred' },
      { status: 500 }
    );
  }
}

/**
 * POST /api/wallets
 * Creates a new wallet
 */
export async function POST(request: NextRequest) {
  try {
    await requireAuth();
    const data = await request.json();

    if (!data.nickname) {
      return NextResponse.json({ error: 'Wallet nickname is required' }, { status: 400 });
    }

    const { api, userContext } = await getAPIContextFromSession(request);
    const wallet = await api.wallets.createWallet(userContext, data);

    return NextResponse.json(wallet);
  } catch (error) {
    logger.error('Error creating wallet', { error });
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'An unknown error occurred' },
      { status: 500 }
    );
  }
}
