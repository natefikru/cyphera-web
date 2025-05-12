import { NextResponse } from 'next/server';
import { PublicAPI } from '@/services/cyphera-api/public';
import { GetPublicProductByPriceIdParams } from '@/types/product';

export async function GET(
  request: Request,
  { params }: { params: GetPublicProductByPriceIdParams }
) {
  const { priceId } = params;
  console.log('priceId', priceId);
  const publicAPI = new PublicAPI();
  const product = await publicAPI.getPublicProductByPriceId(priceId);
  return NextResponse.json(product);
}
