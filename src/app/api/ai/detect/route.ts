import { NextRequest, NextResponse } from 'next/server';

/** Normalizes a detection object from the AI service to match the frontend Detection interface. */
function normalizeDetection(d: Record<string, unknown>): Record<string, unknown> {
  return {
    id: d.id ?? `det-${Date.now()}`,
    label: d.label ?? d.class_name ?? 'unknown',
    confidence: d.confidence ?? 0,
    bbox: d.bbox ?? { x1: 0, y1: 0, x2: 0, y2: 0 },
    estimatedDistanceM: d.estimatedDistanceM ?? d.distance_m ?? 1.0,
    severity: d.severity ?? 'nominal',
    timestamp: d.timestamp ?? new Date().toISOString(),
  };
}

export async function POST(req: NextRequest) {
  const baseUrl = process.env.AI_SERVICE_URL || 'http://localhost:8000';
  const targetUrl = `${baseUrl}/api/ai/detect`;

  try {
    const contentType = req.headers.get('content-type') || '';

    if (contentType.includes('multipart/form-data')) {
      const formData = await req.formData();
      const res = await fetch(targetUrl, {
        method: 'POST',
        body: formData,
        signal: AbortSignal.timeout(3000),
      });

      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.detections)) {
          data.detections = data.detections.map(normalizeDetection);
        }
        return NextResponse.json(data);
      }
    } else {
      const body = await req.json();
      const res = await fetch(targetUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(3000),
      });

      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.detections)) {
          data.detections = data.detections.map(normalizeDetection);
        }
        return NextResponse.json(data);
      }
    }
  } catch {
    // AI Microservice is offline or unreachable
    return NextResponse.json(
      {
        detectionsCount: 0,
        detections: [],
        status: 'ai_service_offline',
        message: 'FastAPI AI perception engine on port 8000 is unreachable.',
      },
      { status: 200 }
    );
  }

  return NextResponse.json({
    detectionsCount: 0,
    detections: [],
  });
}
