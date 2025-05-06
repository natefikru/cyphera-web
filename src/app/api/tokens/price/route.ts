import { NextResponse } from 'next/server';
import { getAPIContext } from '@/lib/cyphera-api/server-api';
import { requireAuth } from '@/lib/auth/require-auth';
import { TokenPricePayload } from '@/types/api';

/**
 * GET /api/tokens/price
 * Gets the price of a token in USD
 */
export async function POST(request: Request) {
  try {
    await requireAuth();
    const { api, userContext } = await getAPIContext();

    const payload = await request.json();

    if (!payload.token_symbol || !payload.fiat_symbol) {
      return NextResponse.json({ error: 'Missing required parameters' }, { status: 400 });
    }

    // TokenPricePayload
    const tokenPricePayload: TokenPricePayload = {
      token_symbol: payload.token_symbol,
      fiat_symbol: payload.fiat_symbol,
    };

    const result = await api.tokens.getTokenPrice(userContext, tokenPricePayload);

    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof Error && error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }
    console.error('Error getting token price:', error);
    const message = error instanceof Error ? error.message : 'Failed to get token price';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
