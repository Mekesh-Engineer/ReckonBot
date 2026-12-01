import { NextResponse } from 'next/server';

export async function GET() {
  const backendUrl = process.env.BACKEND_URL || 'http://localhost:5000';

  try {
    const res = await fetch(`${backendUrl}/api/bot1/ai/models`, {
      cache: 'no-store',
      signal: AbortSignal.timeout(2000),
    });

    if (res.ok) {
      const data = await res.json();
      return NextResponse.json(data);
    }
  } catch {
    // Fallback response
  }

  return NextResponse.json({
    models: [
      {
        id: 'reckonbot-yolov8s-v2',
        name: 'ReckonBot-V2.pt',
        version: '2.0.0',
        architecture: 'YOLOv8s',
        classes: ['female', 'male', 'table', 'door', 'box', 'damaged_box'],
        parametersCount: 11137922,
        mAP50: 0.912,
        mAP50_95: 0.748,
        inferenceLatencyMs: 16.2,
        isCustomTrained: true,
        isActive: true,
      },
    ],
    activeModel: {
      id: 'reckonbot-yolov8s-v2',
      name: 'ReckonBot-V2.pt',
      version: '2.0.0',
    },
    timestamp: new Date().toISOString(),
  });
}
