import { NextResponse } from 'next/server';

export async function GET() {
  const gatewayBase = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/bot1';
  const targetUrl = gatewayBase.replace(/\/latest$/, '') + '/hardware/status';

  try {
    const res = await fetch(targetUrl, {
      cache: 'no-store',
      signal: AbortSignal.timeout(3000),
    });

    if (res.ok) {
      const data = await res.json();
      return NextResponse.json(data);
    }
  } catch (err) {
    console.warn('Backend gateway unreachable for hardware status:', err);
  }

  // Graceful fallback response when gateway is unreachable
  return NextResponse.json({
    bot: {
      id: 'ESP32-WROOM-32-DRIVE',
      name: 'ReckonBot ESP32 Drive Controller',
      type: 'BOT_DRIVE',
      status: 'OFFLINE',
      ip: '192.168.1.50',
      port: 80,
      protocol: 'HTTP REST & Socket.IO 10Hz',
      latencyMs: 0,
      lastSeen: null,
      firmware: 'v2.4.1-freertos',
      reconnectAttempts: 1,
    },
    cam: {
      id: 'ESP32-CAM-AI-THINKER',
      name: 'ReckonBot ESP32-CAM Vision Node',
      type: 'CAM_VISION',
      status: 'OFFLINE',
      ip: '192.168.1.51',
      port: 81,
      protocol: 'HTTP Multipart MJPEG',
      latencyMs: 0,
      lastSeen: null,
      streamUrl: 'http://192.168.1.51:81/stream',
      firmware: 'v1.8.0-psram',
      reconnectAttempts: 1,
    },
    ai: {
      id: 'FASTAPI-YOLOV8-PERCEPTION',
      name: 'FastAPI YOLOv8 AI Perception Engine',
      type: 'AI_MICROSERVICE',
      status: 'OFFLINE',
      ip: '127.0.0.1',
      port: 8000,
      protocol: 'REST & WebSockets',
      latencyMs: 0,
      lastSeen: null,
      firmware: 'YOLOv8n ONNX Engine',
      reconnectAttempts: 0,
    },
    healthScore: 0,
    overallStatus: 'CRITICAL',
    timestamp: new Date().toISOString(),
  });
}

export async function POST(req: Request) {
  const gatewayBase = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/bot1';
  const targetUrl = gatewayBase.replace(/\/latest$/, '') + '/hardware/reconnect';

  try {
    const body = await req.json().catch(() => ({}));
    const res = await fetch(targetUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      cache: 'no-store',
      signal: AbortSignal.timeout(4000),
    });

    if (res.ok) {
      const data = await res.json();
      return NextResponse.json(data);
    }
  } catch (err) {
    console.warn('Backend gateway unreachable for reconnect:', err);
  }

  return NextResponse.json({ status: 'offline_reconnect_failed' }, { status: 503 });
}
