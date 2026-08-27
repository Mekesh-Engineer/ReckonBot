import { NextRequest, NextResponse } from 'next/server';

export async function GET() {
  const gatewayUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/bot1';
  const targetUrl = gatewayUrl.endsWith('/geofence') ? gatewayUrl : `${gatewayUrl}/geofence`;

  try {
    const res = await fetch(targetUrl, {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' },
      cache: 'no-store',
      signal: AbortSignal.timeout(3000),
    });

    if (res.ok) {
      const data = await res.json();
      return NextResponse.json(data);
    }

    return NextResponse.json(
      { error: 'Failed to fetch geofence configuration from backend gateway', status: res.status },
      { status: res.status }
    );
  } catch (err) {
    return NextResponse.json(
      { error: 'Backend gateway unreachable for geofence query', details: String(err) },
      { status: 503 }
    );
  }
}

export async function POST(req: NextRequest) {
  const gatewayUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/bot1';
  const targetUrl = gatewayUrl.endsWith('/geofence') ? gatewayUrl : `${gatewayUrl}/geofence`;

  try {
    const body = await req.json();
    const res = await fetch(targetUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(5000),
    });

    if (res.ok) {
      const data = await res.json();
      return NextResponse.json(data);
    }

    return NextResponse.json(
      { error: 'Failed to deploy geofence configuration to backend gateway', status: res.status },
      { status: res.status }
    );
  } catch (err) {
    return NextResponse.json(
      { error: 'Backend gateway unreachable for geofence deploy', details: String(err) },
      { status: 503 }
    );
  }
}
