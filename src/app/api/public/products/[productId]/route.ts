import { NextResponse } from 'next/server';
import { PublicAPI } from '@/services/cyphera-api/public';

interface RouteParams {
  params: {
    productId: string;
  };
}

export async function GET(request: Request, { params }: RouteParams) {
  const { productId } = params;
  const publicAPI = new PublicAPI();
  const product = await publicAPI.getPublicProduct(productId);
  return NextResponse.json(product);
}
