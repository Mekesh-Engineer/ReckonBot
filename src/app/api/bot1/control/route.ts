import { NextRequest, NextResponse } from 'next/server';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const gatewayUrl = process.env.EXTERNAL_BACKEND_URL || 'http://localhost:5000';

    const res = await fetch(`${gatewayUrl}/api/bot1/control`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(3000),
    });

    const data = await res.json();
    return NextResponse.json(data, { status: res.status });
  } catch (err) {
    return NextResponse.json(
      {
        status: 'error',
        message: 'Backend control gateway unreachable',
        detail: (err as Error).message,
      },
      { status: 503 }
    );
  }
}
