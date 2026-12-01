import { NextResponse } from 'next/server';

export async function GET() {
  const backendUrl = process.env.BACKEND_URL || 'http://localhost:5000';
  const aiUrl = process.env.AI_SERVICE_URL || 'http://localhost:8000';

  try {
    const res = await fetch(`${backendUrl}/api/bot1/ai/detection/status`, {
      cache: 'no-store',
      signal: AbortSignal.timeout(1500),
    });

    if (res.ok) {
      const data = await res.json();
      return NextResponse.json(data);
    }
  } catch {
    try {
      const resAi = await fetch(`${aiUrl}/api/ai/detection/status`, {
        cache: 'no-store',
        signal: AbortSignal.timeout(1500),
      });
      if (resAi.ok) {
        const data = await resAi.json();
        return NextResponse.json(data);
      }
    } catch {
      // Local fallback
    }
  }

  return NextResponse.json({
    state: 'IDLE',
    isDetecting: false,
    model: 'ReckonBot-V2.pt',
    fps: 0,
    inferenceLatencyMs: 0,
    framesProcessed: 0,
    detectionsCount: 0,
    timestamp: Date.now(),
  });
}
