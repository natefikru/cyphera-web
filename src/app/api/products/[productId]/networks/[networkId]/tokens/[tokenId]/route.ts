import { getSession } from '@auth0/nextjs-auth0';
import { NextResponse } from 'next/server';
import { getAPI, updateAPISession } from '@/lib/api-instance';
import type { UpdateProductTokenRequest } from '@/types/api';

interface RouteParams {
  params: {
    productId: string;
    networkId: string;
    tokenId: string;
  };
}

/**
 * PUT /api/products/:productId/networks/:networkId/tokens/:tokenId
 * Updates a product token
 */
export async function PUT(request: Request, { params }: RouteParams) {
  try {
    const session = await getSession();
    if (!session?.user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }

    const body = (await request.json()) as UpdateProductTokenRequest;

    updateAPISession(session);
    const api = getAPI();
    const updatedToken = await api.products.updateProductToken(
      params.productId,
      params.networkId,
      params.tokenId,
      body
    );

    return NextResponse.json(updatedToken);
  } catch (error) {
    console.error('Error updating product token:', error);
    return NextResponse.json({ error: 'Failed to update product token' }, { status: 500 });
  }
}
