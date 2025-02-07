import { getSession } from '@auth0/nextjs-auth0';
import { NextResponse } from 'next/server';
import { getAPI, updateAPISession } from '@/lib/api-instance';

interface RouteParams {
  params: {
    productId: string;
  };
}

/**
 * GET /api/products/[productId]
 * Returns a specific product by ID
 */
export async function GET(_: Request, { params }: RouteParams) {
  try {
    const session = await getSession();
    if (!session?.user) {
      return new NextResponse('Unauthorized', { status: 401 });
    }

    updateAPISession(session);
    const api = getAPI();
    const product = await api.products.getProductById(params.productId);

    return NextResponse.json(product);
  } catch (error) {
    console.error('Failed to fetch product:', error);
    return new NextResponse('Internal Server Error', { status: 500 });
  }
}

/**
 * PUT /api/products/[productId]
 * Updates a specific product by ID
 */
export async function PUT(request: Request, { params }: RouteParams) {
  try {
    const session = await getSession();
    if (!session?.user) {
      return new NextResponse('Unauthorized', { status: 401 });
    }

    const data = await request.json();
    updateAPISession(session);
    const api = getAPI();
    const product = await api.products.updateProduct(params.productId, data);

    return NextResponse.json(product);
  } catch (error) {
    console.error('Failed to update product:', error);
    return new NextResponse('Internal Server Error', { status: 500 });
  }
}

/**
 * DELETE /api/products/[productId]
 * Deletes a specific product by ID
 */
export async function DELETE(_: Request, { params }: RouteParams) {
  try {
    const session = await getSession();
    if (!session?.user) {
      return new NextResponse('Unauthorized', { status: 401 });
    }

    updateAPISession(session);
    const api = getAPI();
    await api.products.deleteProduct(params.productId);

    return new NextResponse(null, { status: 204 });
  } catch (error) {
    console.error('Failed to delete product:', error);
    return new NextResponse('Internal Server Error', { status: 500 });
  }
}
