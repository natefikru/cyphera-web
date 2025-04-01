import { NextResponse } from 'next/server';
import { getAPI } from '@/lib/api-instance';
import { requireAuth } from '@/lib/session';

interface RouteParams {
  params: {
    productId: string;
  };
}

/**
 * POST /api/products/[productId]/publish
 * Creates a new product
 */
export async function POST(_: Request, { params }: RouteParams) {
  try {
    await requireAuth();

    const api = await getAPI();
    const product = await api.products.publishProduct(params.productId);

    return NextResponse.json(product);
  } catch (error) {
    console.log('error', error);
    if (error instanceof Error && error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }
    console.error('Error creating product:', error);
    return NextResponse.json({ error: 'Failed to create product' }, { status: 500 });
  }
}
