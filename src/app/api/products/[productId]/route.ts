import { NextResponse } from 'next/server';
import { getAPI } from '@/lib/api-instance';
import { requireAuth } from '@/lib/session';
import type { ProductRequest } from '@/types/api';

interface RouteParams {
  params: {
    productId: string;
  };
}

/**
 * GET /api/products/[productId]
 * Gets a specific product by ID
 */
export async function GET(_: Request, { params }: RouteParams) {
  try {
    await requireAuth();
    const api = await getAPI();
    const product = await api.products.getProductById(params.productId);
    return NextResponse.json(product);
  } catch (error) {
    if (error instanceof Error && error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }
    console.error('Error getting product:', error);
    return NextResponse.json({ error: 'Failed to get product' }, { status: 500 });
  }
}

/**
 * PUT /api/products/[productId]
 * Updates a specific product by ID
 */
export async function PUT(request: Request, { params }: RouteParams) {
  try {
    await requireAuth();
    const body = (await request.json()) as ProductRequest;

    const api = await getAPI();
    const product = await api.products.updateProduct(params.productId, body);

    return NextResponse.json(product);
  } catch (error) {
    if (error instanceof Error && error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }
    console.error('Error updating product:', error);
    return NextResponse.json({ error: 'Failed to update product' }, { status: 500 });
  }
}

/**
 * DELETE /api/products/[productId]
 * Deletes a specific product by ID
 */
export async function DELETE(_: Request, { params }: RouteParams) {
  try {
    await requireAuth();
    const api = await getAPI();
    await api.products.deleteProduct(params.productId);

    // Return 204 No Content for successful deletion
    return new NextResponse(null, { status: 204 });
  } catch (error) {
    if (error instanceof Error && error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }
    console.error('Error deleting product:', error);
    return NextResponse.json({ error: 'Failed to delete product' }, { status: 500 });
  }
}
