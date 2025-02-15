import { createActaLinkClient } from '@/services/actalink/api';
import { NextResponse } from 'next/server';

export async function GET() {
  try {
    const actaLink = createActaLinkClient();
    const nonce = await actaLink.getNonce();
    return NextResponse.json({ nonce });
  } catch (error) {
    console.error('Failed to get nonce:', error);
    return NextResponse.json({ error: 'Failed to get nonce' }, { status: 500 });
  }
}
