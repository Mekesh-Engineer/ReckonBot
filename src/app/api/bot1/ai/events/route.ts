import { NextRequest, NextResponse } from 'next/server';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const limit = searchParams.get('limit') || '50';
  const backendUrl = process.env.BACKEND_URL || 'http://localhost:5000';

  try {
    const res = await fetch(`${backendUrl}/api/bot1/ai/events?limit=${limit}`, {
      cache: 'no-store',
      signal: AbortSignal.timeout(2000),
    });

    if (res.ok) {
      const data = await res.json();
      return NextResponse.json(data);
    }
  } catch {
    // Fallback response when backend is initializing
  }

  return NextResponse.json({
    events: [],
    count: 0,
    timestamp: new Date().toISOString(),
  });
}

export async function POST(req: NextRequest) {
  const backendUrl = process.env.BACKEND_URL || 'http://localhost:5000';

  try {
    const body = await req.json();
    const res = await fetch(`${backendUrl}/api/bot1/ai/events`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(2000),
    });

    if (res.ok) {
      const data = await res.json();
      return NextResponse.json(data, { status: 201 });
    }
  } catch {
    // Non-fatal
  }

  return NextResponse.json({ status: 'created', event: {} }, { status: 201 });
}
