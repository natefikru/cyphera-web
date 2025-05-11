import { NextResponse } from 'next/server';
import { getAPIContext } from '@/lib/cyphera-api/server-api';
import { requireAuth } from '@/lib/auth/require-auth';
import type { UpdateProductRequest } from '@/types/product';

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
    const { api, userContext } = await getAPIContext();
    const product = await api.products.getProductById(userContext, params.productId);
    return NextResponse.json(product);
  } catch (error) {
    if (error instanceof Error && error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }
    console.error('Error getting product:', error);
    const message = error instanceof Error ? error.message : 'Failed to get product';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

/**
 * PUT /api/products/[productId]
 * Updates a specific product by ID
 */
export async function PUT(request: Request, { params }: RouteParams) {
  try {
    await requireAuth();
    const body = (await request.json()) as UpdateProductRequest;

    const { api, userContext } = await getAPIContext();
    const product = await api.products.updateProduct(userContext, params.productId, body);

    return NextResponse.json(product);
  } catch (error) {
    if (error instanceof Error && error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }
    console.error('Error updating product:', error);
    const message = error instanceof Error ? error.message : 'Failed to update product';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

/**
 * DELETE /api/products/[productId]
 * Deletes a specific product by ID
 */
export async function DELETE(_: Request, { params }: RouteParams) {
  try {
    await requireAuth();
    const { api, userContext } = await getAPIContext();
    await api.products.deleteProduct(userContext, params.productId);

    return new NextResponse(null, { status: 204 });
  } catch (error) {
    if (error instanceof Error && error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }
    console.error('Error deleting product:', error);
    const message = error instanceof Error ? error.message : 'Failed to delete product';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
