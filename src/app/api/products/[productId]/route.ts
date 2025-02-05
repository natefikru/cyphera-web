import { getSession } from '@auth0/nextjs-auth0';
import { NextResponse } from 'next/server';
import { getAPI, updateAPISession } from '@/lib/api-instance';
import type { UpdateProductRequest } from '@/types/api';

/**
 * GET /api/products/:productId
 * Gets a product by ID
 */
export async function GET(request: Request, { params }: { params: { productId: string } }) {
  try {
    const session = await getSession();
    if (!session?.user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }

    updateAPISession(session);
    const api = getAPI();
    const product = await api.products.getProductById(params.productId);

    return NextResponse.json(product);
  } catch (error) {
    console.error('Error fetching product:', error);
    return NextResponse.json({ error: 'Failed to fetch product' }, { status: 500 });
  }
}

/**
 * PUT /api/products/:productId
 * Updates a product by ID
 */
export async function PUT(request: Request, { params }: { params: { productId: string } }) {
  try {
    const session = await getSession();
    if (!session?.user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }

    const body = (await request.json()) as UpdateProductRequest;

    updateAPISession(session);
    const api = getAPI();
    const updatedProduct = await api.products.updateProduct(params.productId, body);

    return NextResponse.json(updatedProduct);
  } catch (error) {
    console.error('Error updating product:', error);
    return NextResponse.json({ error: 'Failed to update product' }, { status: 500 });
  }
}

/**
 * DELETE /api/products/:productId
 * Deletes a product by ID
 */
export async function DELETE(request: Request, { params }: { params: { productId: string } }) {
  try {
    const session = await getSession();
    if (!session?.user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }

    updateAPISession(session);
    const api = getAPI();
    await api.products.deleteProduct(params.productId);

    // Return 204 No Content for successful deletion
    return new NextResponse(null, { status: 204 });
  } catch (error) {
    console.error('Error deleting product:', error);
    return NextResponse.json({ error: 'Failed to delete product' }, { status: 500 });
  }
}
