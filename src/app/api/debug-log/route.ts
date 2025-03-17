import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  try {
    // Parse request body but don't need to use it
    await request.json();
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Debug log error:', error);
    return NextResponse.json({ success: false });
  }
}
