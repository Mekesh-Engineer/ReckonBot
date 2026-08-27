import type { HardwareOverview, DeviceInfo } from '@/store/systemStore';

export interface ReconnectResponse {
  status: string;
  device?: string;
  isOnline?: boolean;
  latencyMs?: number;
}

class HardwareService {
  /**
   * Probes and retrieves live multi-device connectivity diagnostics.
   */
  async getStatus(): Promise<HardwareOverview | null> {
    try {
      const getBaseUrl = () => {
        if (typeof window !== 'undefined') {
          return '';
        }
        return process.env.NEXT_PUBLIC_GATEWAY_URL || 'http://localhost:5000';
      };

      const res = await fetch(`${getBaseUrl()}/api/bot1/hardware/status`, {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' },
        cache: 'no-store',
      });

      if (!res.ok) {
        return null;
      }

      const data: HardwareOverview = await res.json();
      return data;
    } catch (err) {
      console.warn('Hardware status probe error:', err);
      return null;
    }
  }

  /**
   * Triggers an on-demand hardware reconnection probe for a device.
   */
  async reconnect(deviceId: string): Promise<ReconnectResponse | null> {
    try {
      const res = await fetch('/api/bot1/hardware/reconnect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ deviceId }),
      });

      if (!res.ok) return null;
      return await res.json();
    } catch (err) {
      console.warn('Hardware reconnect trigger error:', err);
      return null;
    }
  }
}

export const hardwareService = new HardwareService();
