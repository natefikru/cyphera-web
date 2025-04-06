import { NextResponse } from 'next/server';
import { getAPI } from '@/lib/api-instance';
import { requireAuth } from '@/lib/session';
import type { ProductRequest } from '@/types/api';

/**
 * GET /api/products
 * Gets all products for the current account
 */
export async function GET() {
  try {
    await requireAuth();
    const api = await getAPI();
    const products = await api.products.getProducts();
    return NextResponse.json(products);
  } catch (error) {
    if (error instanceof Error && error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }
    console.error('Error getting products:', error);
    return NextResponse.json({ error: 'Failed to get products' }, { status: 500 });
  }
}

/**
 * POST /api/products
 * Creates a new product
 */
export async function POST(request: Request) {
  try {
    await requireAuth();
    const body = (await request.json()) as ProductRequest;

    const api = await getAPI();
    const product = await api.products.createProduct(body);

    return NextResponse.json(product);
  } catch (error) {
    if (error instanceof Error && error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }
    console.error('Error creating product:', error);
    if (error instanceof Error) {
      console.error('Error details:', error.message);
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ error: 'Failed to create product' }, { status: 500 });
  }
}
