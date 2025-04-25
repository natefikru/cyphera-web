import { NextResponse } from 'next/server';
import { getAPIContext } from '@/lib/cyphera-api/server-api';
import { requireAuth } from '@/lib/auth/require-auth';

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

    const { api, userContext } = await getAPIContext();
    const product = await api.products.publishProduct(userContext, params.productId);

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
