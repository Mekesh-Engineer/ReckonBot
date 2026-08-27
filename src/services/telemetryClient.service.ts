import { io, Socket } from 'socket.io-client';
import type { TelemetrySnapshot } from '@/shared/types';

export type TelemetryCallback = (snapshot: TelemetrySnapshot) => void;
export type StatusCallback = (status: 'connected' | 'connecting' | 'disconnected' | 'error') => void;

class TelemetryClientService {
  private socket: Socket | null = null;
  private listeners: Set<TelemetryCallback> = new Set();
  private statusListeners: Set<StatusCallback> = new Set();
  private currentStatus: 'connected' | 'connecting' | 'disconnected' | 'error' = 'disconnected';

  get status() {
    return this.currentStatus;
  }

  connect(): void {
    if (this.socket?.connected) return;

    const getGatewayUrl = () => {
      if (typeof window !== 'undefined' && window.location.hostname) {
        return `http://${window.location.hostname}:5000`;
      }
      return process.env.NEXT_PUBLIC_WS_URL || 'http://localhost:5000';
    };

    const url = getGatewayUrl();
    this.updateStatus('connecting');

    try {
      this.socket = io(url, {
        transports: ['websocket', 'polling'],
        reconnection: true,
        reconnectionAttempts: Infinity,
        reconnectionDelay: 1000,
        timeout: 5000,
      });

      this.socket.on('connect', () => {
        this.updateStatus('connected');
      });

      this.socket.on('telemetry:update', (snapshot: TelemetrySnapshot) => {
        for (const cb of this.listeners) {
          cb(snapshot);
        }
      });

      this.socket.on('disconnect', () => {
        this.updateStatus('disconnected');
      });

      this.socket.on('connect_error', () => {
        this.updateStatus('disconnected');
      });
    } catch {
      this.updateStatus('disconnected');
    }
  }

  disconnect(): void {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
    this.updateStatus('disconnected');
  }

  subscribe(callback: TelemetryCallback): () => void {
    this.listeners.add(callback);
    return () => {
      this.listeners.delete(callback);
    };
  }

  onStatusChange(callback: StatusCallback): () => void {
    this.statusListeners.add(callback);
    callback(this.currentStatus);
    return () => {
      this.statusListeners.delete(callback);
    };
  }

  async sendControl(cmd: string, pwm?: number, source: 'AI' | 'BLUETOOTH' | 'SYSTEM' = 'BLUETOOTH'): Promise<boolean> {
    try {
      const res = await fetch('/api/bot1/control', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cmd, pwm, source, timestamp: new Date().toISOString() }),
      });
      return res.ok;
    } catch {
      return false;
    }
  }

  async sendHorn(activate: boolean): Promise<boolean> {
    try {
      const res = await fetch('/api/bot1/horn', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ activate }),
      });
      return res.ok;
    } catch {
      return false;
    }
  }

  async sendLight(activate: boolean): Promise<boolean> {
    try {
      const res = await fetch('/api/bot1/light', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ activate }),
      });
      return res.ok;
    } catch {
      return false;
    }
  }

  private updateStatus(status: 'connected' | 'connecting' | 'disconnected' | 'error'): void {
    this.currentStatus = status;
    for (const cb of this.statusListeners) {
      cb(status);
    }
  }
}

export const telemetryClient = new TelemetryClientService();
