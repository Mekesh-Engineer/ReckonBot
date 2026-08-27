import { NextResponse } from 'next/server';

export async function GET() {
  const streamUrl = process.env.NEXT_PUBLIC_STREAM_URL || 'http://10.217.240.221:81/stream';
  return NextResponse.redirect(streamUrl, { status: 307 });
}

