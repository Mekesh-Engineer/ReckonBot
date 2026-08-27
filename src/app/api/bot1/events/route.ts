import { NextResponse } from 'next/server';

export async function GET() {
  const gatewayUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/bot1';
  const targetUrl = gatewayUrl.endsWith('/events') ? gatewayUrl : `${gatewayUrl}/events`;

  try {
    const res = await fetch(targetUrl, {
      cache: 'no-store',
      signal: AbortSignal.timeout(2000),
    });
    if (res.ok) {
      const data = await res.json();
      return NextResponse.json(data);
    }
    return NextResponse.json({
      status: 'offline',
      events: [],
      connected: false,
    });
  } catch {
    return NextResponse.json({
      status: 'offline',
      events: [],
      connected: false,
      message: 'Hardware web server offline',
    });
  }
}
