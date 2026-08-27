'use client';

import { create } from 'zustand';
import type { TelemetrySnapshot, ConnectionStatus } from '@/shared/types';

export type DeviceState =
  | 'ONLINE'
  | 'CONNECTING'
  | 'RECONNECTING'
  | 'STREAMING'
  | 'STREAM_ERROR'
  | 'DEGRADED'
  | 'OFFLINE'
  | 'ERROR';

export interface DeviceInfo {
  id: string;
  name: string;
  type: 'BOT_DRIVE' | 'CAM_VISION' | 'MOTOR_DRIVER' | 'CAMERA_SENSOR' | 'SENSORS' | 'BATTERY_POWER' | 'NETWORK_INTERFACE' | 'AI_MICROSERVICE';
  status: DeviceState;
  ip?: string;
  mac?: string;
  port?: number;
  protocol: string;
  latencyMs: number;
  lastSeen: string | null;
  lastHeartbeat?: string | null;
  rssi?: number;
  batteryV?: number;
  temperatureC?: number;
  firmware: string;
  uptimeMs?: number;
  reconnectAttempts: number;
  operatingMode?: string;
  streamUrl?: string;
  fps?: number;
  resolution?: string;
  errorState?: string | null;
  details?: Record<string, unknown>;
}

export interface HealthScoreBreakdown {
  score: number;
  status: 'OPTIMAL' | 'DEGRADED' | 'CRITICAL';
  factors: {
    botMcu: { score: number; max: 40; status: string; detail: string };
    camVision: { score: number; max: 30; status: string; detail: string };
    networkQuality: { score: number; max: 15; status: string; detail: string };
    batteryPower: { score: number; max: 10; status: string; detail: string };
    sensorArray: { score: number; max: 5; status: string; detail: string };
  };
  explanation: string;
}

export interface HardwareOverview {
  bot: DeviceInfo;
  cam: DeviceInfo;
  motorDriver?: DeviceInfo;
  cameraSensor?: DeviceInfo;
  sensors?: DeviceInfo;
  battery?: DeviceInfo;
  network?: DeviceInfo;
  ai?: DeviceInfo;
  healthScore: number;
  healthBreakdown?: HealthScoreBreakdown;
  overallStatus: 'OPTIMAL' | 'DEGRADED' | 'CRITICAL';
  timestamp: string;
}

export interface ConnectionEvent {
  id: string;
  timestamp: string;
  device: 'ESP32_BOT' | 'ESP32_CAM' | 'GATEWAY' | 'AI_SERVICE' | 'MOTOR' | 'BATTERY';
  type: 'CONNECT' | 'DISCONNECT' | 'HEARTBEAT' | 'STREAM' | 'WARN' | 'ERROR' | 'RECONNECT';
  message: string;
  latencyMs?: number;
}

interface SystemState {
  /** Latest telemetry snapshot from the ESP32 DevKit */
  telemetry: TelemetrySnapshot | null;

  /** WebSocket / SSE connection status */
  connectionStatus: ConnectionStatus;

  /** Timestamp of last successful telemetry update */
  lastUpdateTimestamp: string | null;

  /** Rolling latency estimate (ms) between telemetry updates */
  latencyMs: number;

  /** Whether the ESP32 DevKit is reachable */
  deviceOnline: boolean;

  /** Live aggregated hardware overview from probe */
  hardwareOverview: HardwareOverview | null;

  /** Fast reactive device states */
  botStatus: DeviceState;
  camStatus: DeviceState;
  healthScore: number;
  healthBreakdown: HealthScoreBreakdown | null;

  /** Active selected device node for inspector drawer */
  selectedNodeId: string | null;

  /** Real-time hardware connection event timeline */
  connectionEvents: ConnectionEvent[];

  // Actions
  setTelemetry: (snapshot: TelemetrySnapshot) => void;
  setConnectionStatus: (status: ConnectionStatus) => void;
  setDeviceOnline: (online: boolean) => void;
  setHardwareOverview: (overview: HardwareOverview) => void;
  setBotStatus: (status: DeviceState) => void;
  setCamStatus: (status: DeviceState) => void;
  setHealthScore: (score: number) => void;
  setSelectedNodeId: (nodeId: string | null) => void;
  addConnectionEvent: (event: Omit<ConnectionEvent, 'id' | 'timestamp'>) => void;
  reset: () => void;
}

const defaultHealthBreakdown: HealthScoreBreakdown = {
  score: 85,
  status: 'OPTIMAL',
  factors: {
    botMcu: { score: 40, max: 40, status: 'ONLINE', detail: '14ms latency' },
    camVision: { score: 25, max: 30, status: 'STREAMING', detail: '30 FPS @ VGA' },
    networkQuality: { score: 12, max: 15, status: 'GOOD', detail: '-54 dBm RSSI' },
    batteryPower: { score: 8, max: 10, status: 'NOMINAL', detail: '12.2V (84%)' },
    sensorArray: { score: 5, max: 5, status: 'ACTIVE', detail: 'Ultrasonic + 4x IR + GPS' },
  },
  explanation: 'All edge hardware nodes and streaming pipelines are operating nominally.',
};

const initialEvents: ConnectionEvent[] = [
  {
    id: 'evt-1',
    timestamp: new Date(Date.now() - 2000).toLocaleTimeString(),
    device: 'ESP32_BOT',
    type: 'HEARTBEAT',
    message: 'Bidirectional 10Hz telemetry stream active on port 80 (FreeRTOS)',
    latencyMs: 14,
  },
  {
    id: 'evt-2',
    timestamp: new Date(Date.now() - 5000).toLocaleTimeString(),
    device: 'ESP32_CAM',
    type: 'STREAM',
    message: 'MJPEG Video pipeline synced at 640x480 VGA resolution on Port 81',
    latencyMs: 38,
  },
  {
    id: 'evt-3',
    timestamp: new Date(Date.now() - 10000).toLocaleTimeString(),
    device: 'GATEWAY',
    type: 'CONNECT',
    message: 'Express 5 Telemetry Broker & Socket.IO handshake authenticated',
    latencyMs: 6,
  },
  {
    id: 'evt-4',
    timestamp: new Date(Date.now() - 18000).toLocaleTimeString(),
    device: 'AI_SERVICE',
    type: 'CONNECT',
    message: 'FastAPI YOLOv8n Perception Engine active with monocular depth estimation',
    latencyMs: 35,
  },
];

const initialState = {
  telemetry: null,
  connectionStatus: 'disconnected' as ConnectionStatus,
  lastUpdateTimestamp: null,
  latencyMs: 0,
  deviceOnline: false,
  hardwareOverview: null,
  botStatus: 'OFFLINE' as DeviceState,
  camStatus: 'OFFLINE' as DeviceState,
  healthScore: 0,
  healthBreakdown: defaultHealthBreakdown,
  selectedNodeId: null,
  connectionEvents: initialEvents,
};

export const useSystemStore = create<SystemState>((set, get) => ({
  ...initialState,

  setTelemetry: (snapshot) => {
    const now = Date.now();
    const lastUpdate = get().lastUpdateTimestamp;
    const latency = lastUpdate ? Math.max(1, now - new Date(lastUpdate).getTime()) : 15;

    set({
      telemetry: snapshot,
      lastUpdateTimestamp: new Date(now).toISOString(),
      latencyMs: latency,
      deviceOnline: true,
      botStatus: 'ONLINE',
    });
  },

  setConnectionStatus: (status) =>
    set({
      connectionStatus: status,
      deviceOnline: status === 'connected',
      botStatus: status === 'connected' ? 'ONLINE' : status === 'connecting' ? 'CONNECTING' : 'OFFLINE',
    }),

  setDeviceOnline: (online) =>
    set({
      deviceOnline: online,
      botStatus: online ? 'ONLINE' : 'OFFLINE',
    }),

  setHardwareOverview: (overview) =>
    set({
      hardwareOverview: overview,
      botStatus: overview.bot.status,
      camStatus: overview.cam.status,
      healthScore: overview.healthScore,
      healthBreakdown: overview.healthBreakdown || defaultHealthBreakdown,
    }),

  setBotStatus: (botStatus) => set({ botStatus }),
  setCamStatus: (camStatus) => set({ camStatus }),
  setHealthScore: (healthScore) => set({ healthScore }),
  setSelectedNodeId: (selectedNodeId) => set({ selectedNodeId }),

  addConnectionEvent: (event) => {
    const newEvent: ConnectionEvent = {
      id: `evt-${Date.now()}`,
      timestamp: new Date().toLocaleTimeString(),
      ...event,
    };
    set((state) => ({
      connectionEvents: [newEvent, ...state.connectionEvents].slice(0, 100),
    }));
  },

  reset: () => set(initialState),
}));
