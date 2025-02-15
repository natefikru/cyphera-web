import { createActaLinkClient } from '@/services/actalink/api';
import { NextResponse } from 'next/server';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const address = searchParams.get('address');

  if (!address) {
    return NextResponse.json({ error: 'Address is required' }, { status: 400 });
  }

  try {
    const actaLink = createActaLinkClient();
    const exists = await actaLink.isUserAvailable(address);

    return NextResponse.json({ exists });
  } catch (error) {
    console.error('Failed to check user existence:', error);
    return NextResponse.json({ error: 'Failed to check user existence' }, { status: 500 });
  }
}
