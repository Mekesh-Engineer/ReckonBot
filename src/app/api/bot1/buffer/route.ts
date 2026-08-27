import { NextResponse } from 'next/server';

export async function GET() {
  try {
    const res = await fetch('http://localhost:5000/api/bot1/buffer', {
      cache: 'no-store',
      signal: AbortSignal.timeout(1000),
    });
    if (res.status === 200) {
      const data = await res.json();
      return NextResponse.json(data);
    }
  } catch {
    // Fallback
  }

  return NextResponse.json({ count: 0, snapshots: [] });
}
