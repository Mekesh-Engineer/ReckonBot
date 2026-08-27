import axios from 'axios';
import { env } from '../config/env.js';
import { logger } from '../utils/logger.js';
import { DeviceOfflineError } from '../utils/exceptions.js';

export interface DeviceHealthState {
  isOnline: boolean;
  latencyMs: number;
  lastSeen: string | null;
  batteryV?: number;
  ip: string;
}

/**
 * HTTP REST client for dispatching commands and tracking health of the ESP32 DevKit MCU.
 */
class DeviceClientService {
  private get baseUrl(): string {
    return `http://${env.ESP32_DRIVE_IP}:${env.ESP32_DRIVE_PORT}`;
  }
  private readonly timeout = 3000; // 3 second timeout for edge device

  private healthState: DeviceHealthState = {
    isOnline: false,
    latencyMs: 0,
    lastSeen: null,
    ip: env.ESP32_DRIVE_IP,
  };

  private watchdogInterval: NodeJS.Timeout | null = null;

  constructor() {
    this.startWatchdog();
  }

  /**
   * Periodic 3-second heartbeat watchdog to actively verify MCU connectivity.
   */
  public startWatchdog(intervalMs = 3000): void {
    if (this.watchdogInterval) clearInterval(this.watchdogInterval);

    this.watchdogInterval = setInterval(async () => {
      await this.probeHealth();
    }, intervalMs);
  }

  /**
   * Actively probe the ESP32 MCU health status.
   */
  async probeHealth(): Promise<DeviceHealthState> {
    const start = Date.now();
    try {
      const res = await axios.get(`${this.baseUrl}/status`, { timeout: 1500 });
      const latency = Date.now() - start;

      this.healthState = {
        isOnline: res.status === 200,
        latencyMs: latency,
        lastSeen: new Date().toISOString(),
        batteryV: res.data?.battery?.voltageV || undefined,
        ip: env.ESP32_DRIVE_IP,
      };
    } catch {
      this.healthState = {
        ...this.healthState,
        isOnline: false,
        latencyMs: 0,
      };
    }
    return this.healthState;
  }

  public getHealth(): DeviceHealthState {
    return { ...this.healthState };
  }

  /**
   * Dispatch motion or emergency stop command to the ESP32 DevKit.
   */
  async sendControl(cmd: string, pwm?: number): Promise<void> {
    const url = `${this.baseUrl}/control`;
    const params = { cmd, ...(pwm !== undefined ? { pwm } : {}) };

    try {
      const res = await axios.get(url, { params, timeout: this.timeout });
      this.healthState.isOnline = true;
      this.healthState.lastSeen = new Date().toISOString();
      logger.info({ cmd, pwm, status: res.status }, 'Control command dispatched to MCU');
    } catch (error) {
      this.healthState.isOnline = false;
      logger.error({ cmd, error }, 'Failed to dispatch control command to MCU');
      throw new DeviceOfflineError('ESP32 Drive MCU');
    }
  }

  /**
   * Trigger or attempt horn actuation on the ESP32 DevKit.
   */
  async sendHorn(activate: boolean): Promise<void> {
    const url = `${this.baseUrl}/horn`;
    const params = { state: activate ? 'on' : 'off' };

    try {
      const res = await axios.get(url, { params, timeout: this.timeout });
      this.healthState.isOnline = true;
      this.healthState.lastSeen = new Date().toISOString();
      logger.info({ activate, status: res.status }, 'Horn command dispatched to MCU');
    } catch (error) {
      this.healthState.isOnline = false;
      logger.error({ activate, error }, 'Failed to dispatch horn command to MCU');
      throw new DeviceOfflineError('ESP32 Drive MCU');
    }
  }

  /**
   * Trigger front headlights state on the ESP32 DevKit.
   */
  async sendLight(activate: boolean): Promise<void> {
    const url = `${this.baseUrl}/light`;
    const params = { state: activate ? 'on' : 'off' };

    try {
      const res = await axios.get(url, { params, timeout: this.timeout });
      this.healthState.isOnline = true;
      this.healthState.lastSeen = new Date().toISOString();
      logger.info({ activate, status: res.status }, 'Light command dispatched to MCU');
    } catch (error) {
      this.healthState.isOnline = false;
      logger.error({ activate, error }, 'Failed to dispatch light command to MCU');
      throw new DeviceOfflineError('ESP32 Drive MCU');
    }
  }

  /**
   * Fetch live status snapshot directly from the ESP32 DevKit.
   */
  async fetchStatus(): Promise<unknown> {
    const url = `${this.baseUrl}/status`;

    try {
      const res = await axios.get(url, { timeout: this.timeout });
      this.healthState.isOnline = true;
      this.healthState.lastSeen = new Date().toISOString();
      return res.data;
    } catch (error) {
      this.healthState.isOnline = false;
      logger.error({ error }, 'Failed to fetch status from MCU');
      throw new DeviceOfflineError('ESP32 Drive MCU');
    }
  }

  /**
   * Push dynamic geofence configuration to the ESP32 DevKit.
   */
  async syncGeofences(zones: any[]): Promise<boolean> {
    const url = `${this.baseUrl}/geofence/sync`;
    const payload = {
      botId: 'bot1',
      version: Math.floor(Date.now() / 1000),
      count: zones.length,
      zones: zones.map((z: any) => ({
        id: z.id || 'zone',
        name: z.name || 'Zone',
        lat: z.shape?.center?.latitude ?? z.lat ?? 0,
        lon: z.shape?.center?.longitude ?? z.lon ?? 0,
        radiusM: z.shape?.radiusM ?? z.radiusM ?? 50,
        speedLimitPWM: z.speedLimitPWM ?? 100,
        isQuietZone: Boolean(z.isQuietZone),
        isRestricted: Boolean(z.isRestricted),
      })),
    };

    try {
      const res = await axios.post(url, payload, {
        timeout: 4000,
        headers: { 'Content-Type': 'application/json' },
      });
      this.healthState.isOnline = true;
      this.healthState.lastSeen = new Date().toISOString();
      logger.info({ count: zones.length, status: res.status }, 'Geofence configuration pushed to MCU');
      return res.status === 200;
    } catch (error) {
      logger.warn({ error: (error as Error).message }, 'Failed to push geofence configuration to MCU (will retry on MCU boot or next deploy)');
      return false;
    }
  }

  /**
   * Push active control mode (AUTOMATIC / MANUAL) to the ESP32 DevKit.
   */
  async setMode(mode: 'AUTOMATIC' | 'MANUAL'): Promise<void> {
    const url = `${this.baseUrl}/control/mode`;
    const params = { mode };

    try {
      await axios.get(url, { params, timeout: this.timeout });
      logger.info({ mode }, 'Control mode pushed to MCU');
    } catch (error) {
      logger.warn({ mode, error: (error as Error).message }, 'Notice: MCU offline for mode sync (will enforce on next command)');
    }
  }
}

/** Singleton instance */
export const deviceClient = new DeviceClientService();
