'use client';

import { create } from 'zustand';
import type {
  ControlMode,
  ControlSource,
  ActiveControllerType,
  ControlCommand,
  ControlManagerStatus,
} from '@/shared/types';
import { DOMAIN_TO_BT_SPP_MAP } from '@/shared/types';

export interface BluetoothDeviceState {
  isConnected: boolean;
  deviceName: string | null;
  rssi: number | null;
  error: string | null;
  isScanning: boolean;
  lastRxSpp: string | null;
  lastTxSpp: string | null;
}

export interface AIAutopilotState {
  isEngaged: boolean;
  currentAction: string;
  targetSpeedPwm: number;
  obstacleDistanceM: number | null;
  confidence: number;
  hazardLevel: 'SAFE' | 'CAUTION' | 'CRITICAL';
  latestDecision: string | null;
  lastDecisionTimestamp: string | null;
}

export interface CommandHistoryItem {
  id: string;
  source: ControlSource;
  cmd: ControlCommand;
  pwm?: number;
  timestamp: string;
  status: 'dispatched' | 'rejected' | 'error';
  reason?: string;
}

interface ControlState {
  mode: ControlMode;
  activeController: ActiveControllerType;
  isSwitchingMode: boolean;
  arbitrationError: string | null;
  isEmergencyStopped: boolean;
  stopReason: string | null;
  watchdogActive: boolean;
  isBackendConnected: boolean;

  bluetoothState: BluetoothDeviceState;
  aiAutopilotState: AIAutopilotState;

  lastCommand: {
    source: ControlSource;
    cmd: ControlCommand;
    pwm?: number;
    timestamp: string;
  } | null;
  commandHistory: CommandHistoryItem[];

  // Actions
  setMode: (newMode: ControlMode, reason?: string) => Promise<boolean>;
  dispatchCommand: (cmd: ControlCommand, pwm?: number, sourceOverride?: ControlSource) => Promise<boolean>;
  emergencyStop: (reason?: string) => Promise<void>;
  connectBluetooth: () => Promise<boolean>;
  disconnectBluetooth: () => void;
  sendBluetoothRawSpp: (sppChar: string) => Promise<boolean>;
  setAIAutopilotState: (patch: Partial<AIAutopilotState>) => void;
  updateFromRemoteStatus: (status: ControlManagerStatus) => void;
  clearArbitrationError: () => void;
}

// In-browser Web Bluetooth cache references
let cachedBtDevice: any = null;
let cachedBtCharacteristic: any = null;

export const useControlStore = create<ControlState>((set, get) => ({
  mode: 'MANUAL',
  activeController: 'WIFI_CONTROLLER',
  isSwitchingMode: false,
  arbitrationError: null,
  isEmergencyStopped: false,
  stopReason: null,
  watchdogActive: false,
  isBackendConnected: true,

  bluetoothState: {
    isConnected: false,
    deviceName: null,
    rssi: null,
    error: null,
    isScanning: false,
    lastRxSpp: null,
    lastTxSpp: null,
  },

  aiAutopilotState: {
    isEngaged: false,
    currentAction: 'STANDBY',
    targetSpeedPwm: 180,
    obstacleDistanceM: null,
    confidence: 0.94,
    hazardLevel: 'SAFE',
    latestDecision: 'Perception Guard Active — Standby for Autopilot Engagement',
    lastDecisionTimestamp: null,
  },

  lastCommand: null,
  commandHistory: [],

  setMode: async (newMode: ControlMode, reason = 'User cockpit toggle') => {
    if (get().mode === newMode && !get().isSwitchingMode) return true;

    set({ isSwitchingMode: true, arbitrationError: null });

    try {
      // 1. Immediately dispatch safe STOP to prevent runaway during transition
      await get().dispatchCommand('STOP', 0, 'SYSTEM');

      // 2. Call backend authoritative mode switch endpoint
      const res = await fetch('/api/bot1/control/mode', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: newMode, reason }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.message || `Mode switch failed with status ${res.status}`);
      }

      const data = await res.json();
      const updatedMode: ControlMode = data.mode || newMode;
      const updatedController: ActiveControllerType =
        data.activeController || (updatedMode === 'AUTOMATIC' ? 'AI_AUTOPILOT' : 'WIFI_CONTROLLER');

      set({
        mode: updatedMode,
        activeController: updatedController,
        isSwitchingMode: false,
        isEmergencyStopped: false,
        stopReason: null,
        aiAutopilotState: {
          ...get().aiAutopilotState,
          isEngaged: updatedMode === 'AUTOMATIC',
          currentAction: updatedMode === 'AUTOMATIC' ? 'AUTONOMOUS_CRUISE' : 'STANDBY',
        },
      });

      return true;
    } catch (err) {
      set({
        isSwitchingMode: false,
        arbitrationError: (err as Error).message || 'Failed to switch control mode',
      });
      return false;
    }
  },

  dispatchCommand: async (cmd: ControlCommand, pwm?: number, sourceOverride?: ControlSource) => {
    const currentMode = get().mode;
    const source: ControlSource = sourceOverride || (currentMode === 'AUTOMATIC' ? 'AI' : 'WIFI');

    // Client-side quick arbitration pre-check (except for emergency stop)
    if (cmd !== 'STOP') {
      if (currentMode === 'AUTOMATIC' && (source === 'WIFI' || source === 'BLUETOOTH')) {
        set({
          arbitrationError: 'Manual Wi-Fi commands are locked out while Automatic (AI) mode is active.',
        });
        return false;
      }
      if (currentMode === 'MANUAL' && source === 'AI') {
        set({
          arbitrationError: 'AI Autopilot commands are locked out while Manual (Wi-Fi) mode is active.',
        });
        return false;
      }
    }

    const sppChar = DOMAIN_TO_BT_SPP_MAP[cmd] || 'S';
    const timestamp = new Date().toISOString();

    // Optimistically update SPP transmit history
    set((state) => ({
      bluetoothState: {
        ...state.bluetoothState,
        lastTxSpp: sppChar,
      },
    }));

    try {
      // If Web Bluetooth GATT characteristic is connected and in Manual mode, transmit byte
      if (cachedBtCharacteristic && source === 'BLUETOOTH') {
        try {
          const encoder = new TextEncoder();
          await cachedBtCharacteristic.writeValue(encoder.encode(sppChar));
        } catch (btErr) {
          console.warn('[Web Bluetooth] Direct SPP write failed, falling back to gateway proxy:', btErr);
        }
      }

      // Dispatch through Authoritative Backend Control Gateway
      const res = await fetch('/api/bot1/control', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          source,
          cmd,
          pwm,
          timestamp,
        }),
      });

      const responseData = await res.json().catch(() => ({}));

      if (!res.ok) {
        const errorReason = responseData.message || responseData.error || `HTTP ${res.status}`;
        const historyItem: CommandHistoryItem = {
          id: `cmd-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
          source,
          cmd,
          pwm,
          timestamp,
          status: 'rejected',
          reason: errorReason,
        };

        set((state) => ({
          arbitrationError: errorReason,
          commandHistory: [historyItem, ...state.commandHistory].slice(0, 50),
        }));
        return false;
      }

      // Success
      const historyItem: CommandHistoryItem = {
        id: `cmd-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        source,
        cmd,
        pwm,
        timestamp,
        status: 'dispatched',
      };

      set((state) => ({
        arbitrationError: null,
        isEmergencyStopped: cmd === 'STOP',
        stopReason: cmd === 'STOP' ? 'OPERATOR_STOP' : null,
        lastCommand: { source, cmd, pwm, timestamp },
        commandHistory: [historyItem, ...state.commandHistory].slice(0, 50),
      }));

      return true;
    } catch (err) {
      const errorMsg = (err as Error).message || 'Failed to dispatch command';
      const historyItem: CommandHistoryItem = {
        id: `cmd-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        source,
        cmd,
        pwm,
        timestamp,
        status: 'error',
        reason: errorMsg,
      };

      set((state) => ({
        arbitrationError: errorMsg,
        commandHistory: [historyItem, ...state.commandHistory].slice(0, 50),
      }));
      return false;
    }
  },

  emergencyStop: async (reason = 'EMERGENCY_STOP') => {
    set({ isEmergencyStopped: true, stopReason: reason });
    await get().dispatchCommand('STOP', 0, 'SYSTEM');
  },

  connectBluetooth: async () => {
    const nav = typeof window !== 'undefined' ? (navigator as unknown as { bluetooth?: any }) : null;
    if (!nav || !nav.bluetooth) {
      set((state) => ({
        bluetoothState: {
          ...state.bluetoothState,
          error: 'Web Bluetooth is not supported in this browser. Please use Chrome/Edge or paired mobile app.',
        },
      }));
      return false;
    }

    set((state) => ({
      bluetoothState: {
        ...state.bluetoothState,
        isScanning: true,
        error: null,
      },
    }));

    try {
      // Standard SPP/Nordic UART UUIDs
      const device = await nav.bluetooth.requestDevice({
        filters: [
          { namePrefix: 'ReckonBot' },
          { name: 'ReckonBot-BT' },
        ],
        optionalServices: [
          '0000ffe0-0000-1000-8000-00805f9b34fb',
          '6e400001-b5a3-f393-e0a9-e50e24dcca9e',
          'battery_service',
        ],
      });

      cachedBtDevice = device;

      device.addEventListener('gattserverdisconnected', () => {
        cachedBtCharacteristic = null;
        set((state) => ({
          bluetoothState: {
            ...state.bluetoothState,
            isConnected: false,
            deviceName: null,
            error: 'Bluetooth connection lost.',
          },
        }));
        get().emergencyStop('BLUETOOTH_DISCONNECTED');
      });

      const server = await device.gatt?.connect();
      if (server) {
        // Try getting UART SPP service if exposed
        try {
          const services = await server.getPrimaryServices();
          if (services.length > 0) {
            const chars = await services[0].getCharacteristics();
            if (chars.length > 0) {
              cachedBtCharacteristic = chars[0];
            }
          }
        } catch {
          // Connected at GATT level
        }
      }

      set((state) => ({
        bluetoothState: {
          ...state.bluetoothState,
          isConnected: true,
          deviceName: device.name || 'ReckonBot-BT',
          isScanning: false,
          error: null,
        },
      }));

      return true;
    } catch (err) {
      set((state) => ({
        bluetoothState: {
          ...state.bluetoothState,
          isScanning: false,
          error: (err as Error).message || 'Bluetooth connection was cancelled or failed.',
        },
      }));
      return false;
    }
  },

  disconnectBluetooth: () => {
    if (cachedBtDevice && cachedBtDevice.gatt?.connected) {
      cachedBtDevice.gatt.disconnect();
    }
    cachedBtDevice = null;
    cachedBtCharacteristic = null;

    set((state) => ({
      bluetoothState: {
        ...state.bluetoothState,
        isConnected: false,
        deviceName: null,
        error: null,
      },
    }));

    get().emergencyStop('BLUETOOTH_DISCONNECTED');
  },

  sendBluetoothRawSpp: async (sppChar: string) => {
    const char = sppChar.trim();
    if (!char) return false;

    // Look up command from SPP char
    const { BT_SPP_COMMAND_MAP } = await import('@/shared/types');
    const mapping = BT_SPP_COMMAND_MAP[char] || { cmd: 'STOP' };
    return get().dispatchCommand(mapping.cmd, mapping.pwm, 'BLUETOOTH');
  },

  setAIAutopilotState: (patch: Partial<AIAutopilotState>) => {
    set((state) => ({
      aiAutopilotState: {
        ...state.aiAutopilotState,
        ...patch,
      },
    }));
  },

  updateFromRemoteStatus: (status: ControlManagerStatus) => {
    set((state) => ({
      mode: status.mode,
      activeController: status.activeController,
      isEmergencyStopped: status.isEmergencyStopped,
      stopReason: status.stopReason,
      watchdogActive: status.watchdogActive,
      lastCommand: status.lastCommand,
    }));
  },

  clearArbitrationError: () => set({ arbitrationError: null }),
}));
