import { NextRequest, NextResponse } from 'next/server';
import { getAPIContextFromSession } from '@/lib/cyphera-api/server-api';
import { requireAuth } from '@/lib/auth/require-auth';
import type { CreateProductRequest } from '@/types/product';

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

    // Pass context and pagination params to API call
    const productsResponse = await api.products.getProducts(userContext, {
      page: page ? Number(page) : undefined,
      limit: limit ? Number(limit) : undefined,
    });
    
    return NextResponse.json(productsResponse);
  } catch (error) {
    if (error instanceof Error && error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }
    console.error('Error getting products:', error);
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
    console.error('Error creating product:', error);
    const message = error instanceof Error ? error.message : 'Failed to create product';
    // Check if it might be a validation error (e.g., 400, 422) vs server error (500)
    // This requires the API to return appropriate status codes
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const status = (error as any)?.status === 400 || (error as any)?.status === 422 ? 400 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
