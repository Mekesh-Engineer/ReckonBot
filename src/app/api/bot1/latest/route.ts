import { NextResponse } from 'next/server';

export async function GET() {
  const gatewayUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/bot1';
  const targetUrl = gatewayUrl.endsWith('/latest') ? gatewayUrl : `${gatewayUrl}/latest`;

  try {
    const res = await fetch(targetUrl, {
      cache: 'no-store',
      signal: AbortSignal.timeout(1500),
    });
    if (res.ok) {
      const data = await res.json();
      return NextResponse.json({ ...data, connected: true });
    }
  } catch {
    // Hardware web server is offline
  }

  return NextResponse.json({
    connected: false,
    status: 'offline',
    botId: null,
    message: 'Hardware gateway server offline',
  });
}
