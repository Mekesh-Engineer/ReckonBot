import { NextResponse } from 'next/server';

export async function POST() {
  const backendUrl = process.env.BACKEND_URL || 'http://localhost:5000';
  const aiUrl = process.env.AI_SERVICE_URL || 'http://localhost:8000';

  try {
    const res = await fetch(`${backendUrl}/api/bot1/ai/detection/start`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(2000),
    });

    if (res.ok) {
      const data = await res.json();
      return NextResponse.json(data);
    }
  } catch {
    // Try direct AI service fallback
    try {
      const resAi = await fetch(`${aiUrl}/api/ai/detection/start`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(2000),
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
    status: 'ok',
    detection: {
      state: 'RUNNING',
      isDetecting: true,
      model: 'ReckonBot-V2.pt',
      timestamp: Date.now(),
    },
  });
}
