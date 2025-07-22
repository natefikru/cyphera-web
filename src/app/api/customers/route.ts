import { NextRequest, NextResponse } from 'next/server';
import { getAPIContextFromSession } from '@/lib/api/server/server-api';
import logger from '@/lib/core/logger/logger';
import {
  createCachedResponse,
  CACHE_CONFIGS,
  checkETag,
  notModifiedResponse,
} from '@/lib/cache/cache-headers';
import { withCache, generateCacheKey, CACHE_DURATIONS } from '@/lib/cache/api-cache';

/**
 * GET /api/customers
 * Fetch customers with pagination
 */
export async function GET(request: NextRequest) {
  try {
    // Extract query parameters
    const { searchParams } = new URL(request.url);
    const page = Number(searchParams.get('page')) || 1;
    const limit = Number(searchParams.get('limit')) || 10;

    // Get authenticated API context from session
    const { api, userContext } = await getAPIContextFromSession(request);

    // Generate cache key based on user and pagination
    const cacheKey = generateCacheKey(`customers:${userContext.account_id}`, {
      page,
      limit,
    });

    // Use server-side caching
    const customers = await withCache(
      cacheKey,
      async () => {
        return await api.customers.getCustomers(userContext, { page, limit });
      },
      CACHE_DURATIONS.CUSTOMERS
    );

    // Check ETag for client-side caching
    if (checkETag(request, customers)) {
      return notModifiedResponse();
    }

    // Return cached response with appropriate headers
    return createCachedResponse(customers, CACHE_CONFIGS.USER_DATA);
  } catch (error) {
    logger.error('Customers API error', { error });
    const message = error instanceof Error ? error.message : 'Failed to fetch customers';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

/**
 * POST /api/customers
 * Create a new customer
 */
export async function POST(request: NextRequest) {
  try {
    // Parse request body
    const customerData = await request.json();

    // Get authenticated API context from session
    const { api, userContext } = await getAPIContextFromSession(request);

    // Create customer in backend
    const customer = await api.customers.createCustomer(userContext, customerData);

    return NextResponse.json(customer);
  } catch (error) {
    logger.error('Create customer API error', { error });
    const message = error instanceof Error ? error.message : 'Failed to create customer';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
