import { NextRequest, NextResponse } from 'next/server';
import { getAPIContextFromSession } from '@/lib/api/server/server-api';
import { requireAuth } from '@/lib/auth/guards/require-auth';
import type { CreateProductRequest } from '@/types/product';
import { logger } from '@/lib/core/logger/logger';
import {
  createCachedResponse,
  CACHE_CONFIGS,
  checkETag,
  notModifiedResponse,
} from '@/lib/cache/cache-headers';
import { withCache, generateCacheKey, CACHE_DURATIONS } from '@/lib/cache/api-cache';

/**
 * GET /api/products
 * Gets all products for the current account
 */
export async function GET(request: NextRequest) {
  try {
    await requireAuth();

    // Handle potential pagination params from request URL
    const { searchParams } = new URL(request.url);
    const page = searchParams.get('page') || undefined;
    const limit = searchParams.get('limit') || undefined;

    const { api, userContext } = await getAPIContextFromSession(request);

    // Generate cache key based on user and pagination
    const cacheKey = generateCacheKey(`products:${userContext.account_id}`, {
      page: page || 'default',
      limit: limit || 'default',
    });

    // Use server-side caching
    const productsResponse = await withCache(
      cacheKey,
      async () => {
        return await api.products.getProducts(userContext, {
          page: page ? Number(page) : undefined,
          limit: limit ? Number(limit) : undefined,
        });
      },
      CACHE_DURATIONS.PRODUCTS
    );

    // Check ETag for client-side caching
    if (checkETag(request, productsResponse)) {
      return notModifiedResponse();
    }

    // Return cached response with appropriate headers
    return createCachedResponse(productsResponse, CACHE_CONFIGS.SHARED_DATA);
  } catch (error) {
    if (error instanceof Error && error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }
    logger.error('Error getting products', {
      error: error instanceof Error ? error.message : error,
    });
    const message = error instanceof Error ? error.message : 'Failed to get products';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

/**
 * POST /api/products
 * Creates a new product
 */
export async function POST(request: NextRequest) {
  try {
    await requireAuth();
    const body = (await request.json()) as CreateProductRequest;

    const { api, userContext } = await getAPIContextFromSession(request);
    // Pass context to API call
    const product = await api.products.createProduct(userContext, body);

    return NextResponse.json(product);
  } catch (error) {
    if (error instanceof Error && error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }
    logger.error('Error creating product', {
      error: error instanceof Error ? error.message : error,
    });
    const message = error instanceof Error ? error.message : 'Failed to create product';
    // Check if it might be a validation error (e.g., 400, 422) vs server error (500)
    // This requires the API to return appropriate status codes
    interface APIError extends Error {
      status?: number;
    }
    const apiError = error as APIError;
    const status = apiError?.status === 400 || apiError?.status === 422 ? 400 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
