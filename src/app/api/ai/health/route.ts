import { NextResponse } from 'next/server';

export async function GET() {
  const baseUrl = process.env.AI_SERVICE_URL || 'http://localhost:8000';
  const targetUrl = baseUrl.endsWith('/health') || baseUrl.endsWith('/healthz')
    ? baseUrl
    : `${baseUrl}/api/ai/health`;

  try {
    const res = await fetch(targetUrl, {
      cache: 'no-store',
      signal: AbortSignal.timeout(2000),
    });
    if (res.ok) {
      const data = await res.json();
      return NextResponse.json({ ...data, status: 'ok', connected: true });
    }
  } catch {
    // Standalone or unreachable
  }

  return NextResponse.json({
    status: 'offline',
    service: 'yolov8-perception-node',
    connected: false,
    model: 'yolov8n.pt',
  });
}
