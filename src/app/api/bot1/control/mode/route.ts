import { NextRequest, NextResponse } from 'next/server';

export async function GET() {
  try {
    const gatewayUrl = process.env.EXTERNAL_BACKEND_URL || 'http://localhost:5000';
    const res = await fetch(`${gatewayUrl}/api/bot1/control/mode`, {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' },
      cache: 'no-store',
      signal: AbortSignal.timeout(2500),
    });

    if (res.ok) {
      const data = await res.json();
      return NextResponse.json(data);
    }
  } catch {
    // Fallback if backend is starting up
  }

  return NextResponse.json({
    mode: 'MANUAL',
    activeController: 'BLUETOOTH_CONTROLLER',
    status: {
      mode: 'MANUAL',
      activeController: 'BLUETOOTH_CONTROLLER',
      carConnected: false,
      bluetoothConnected: false,
      aiConnected: false,
      lastCommand: null,
      lastCommandTimestamp: null,
      isEmergencyStopped: false,
      stopReason: null,
      watchdogActive: false,
      timestamp: new Date().toISOString(),
    },
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const gatewayUrl = process.env.EXTERNAL_BACKEND_URL || 'http://localhost:5000';

    const res = await fetch(`${gatewayUrl}/api/bot1/control/mode`, {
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
        message: 'Failed to communicate mode switch to backend gateway',
        detail: (err as Error).message,
      },
      { status: 503 }
    );
  }
}
