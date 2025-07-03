import { NextRequest, NextResponse } from 'next/server';
import { PublicAPI } from '@/services/cyphera-api/public';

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
    console.error('Failed to fetch price:', error);
    return NextResponse.json(
      { error: 'Failed to fetch price' },
      { status: 500 }
    );
  }
}
