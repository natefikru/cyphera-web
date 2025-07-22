import { NextRequest, NextResponse } from 'next/server';
import { PublicAPI } from '@/services/cyphera-api/public';
import logger from '@/lib/core/logger/logger';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ priceId: string }> }
) {
  try {
    const { priceId } = await params;

    const publicAPI = new PublicAPI();
    const product = await publicAPI.getPublicProductByPriceId(priceId);

    return NextResponse.json(product);
  } catch (error) {
    logger.error('Failed to fetch price', { error });
    return NextResponse.json({ error: 'Failed to fetch price' }, { status: 500 });
  }
}
