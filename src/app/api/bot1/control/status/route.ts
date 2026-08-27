import { NextResponse } from 'next/server';

export async function GET() {
  try {
    const gatewayUrl = process.env.EXTERNAL_BACKEND_URL || 'http://localhost:5000';
    const res = await fetch(`${gatewayUrl}/api/bot1/control/status`, {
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
    // Fallback status
  }

  return NextResponse.json({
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
  });
}
