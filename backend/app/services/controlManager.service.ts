import { deviceClient } from './deviceClient.service.js';
import { telemetryStore } from './telemetryStore.service.js';
import {
  ValidationError,
  ControlArbitrationError,
  GeofenceViolationError,
} from '../utils/exceptions.js';
import { logger } from '../utils/logger.js';

export type ControlMode = 'AUTOMATIC' | 'MANUAL';
export type ControlSource = 'AI' | 'BLUETOOTH' | 'SYSTEM';
export type ActiveControllerType = 'AI_AUTOPILOT' | 'BLUETOOTH_CONTROLLER' | 'NONE';

export type ControlCommand =
  | 'FORWARD'
  | 'BACKWARD'
  | 'LEFT'
  | 'RIGHT'
  | 'STOP'
  | 'PIVOT_LEFT'
  | 'PIVOT_RIGHT'
  | 'FORWARD_LEFT'
  | 'FORWARD_RIGHT'
  | 'BACKWARD_LEFT'
  | 'BACKWARD_RIGHT'
  | 'HORN_TRIGGER'
  | 'LIGHT_ON'
  | 'LIGHT_OFF'
  | 'LIGHT_TOGGLE';

export interface ControlManagerStatus {
  mode: ControlMode;
  activeController: ActiveControllerType;
  carConnected: boolean;
  bluetoothConnected: boolean;
  aiConnected: boolean;
  lastCommand: {
    source: ControlSource;
    cmd: ControlCommand;
    pwm?: number;
    timestamp: string;
  } | null;
  lastCommandTimestamp: string | null;
  isEmergencyStopped: boolean;
  stopReason: string | null;
  watchdogActive: boolean;
  timestamp: string;
}

export interface ControlCommandRequest {
  source: ControlSource;
  cmd: string;
  pwm?: number;
  timestamp?: string;
  metadata?: Record<string, unknown>;
}

// Giristudio SPP command mapping fallback
const SPP_MAP: Record<string, ControlCommand> = {
  F: 'FORWARD',
  B: 'BACKWARD',
  L: 'LEFT',
  R: 'RIGHT',
  G: 'FORWARD_LEFT',
  H: 'FORWARD_RIGHT',
  I: 'BACKWARD_LEFT',
  J: 'BACKWARD_RIGHT',
  S: 'STOP',
  Y: 'HORN_TRIGGER',
  U: 'LIGHT_ON',
  u: 'LIGHT_OFF',
};

const VALID_COMMANDS = new Set<ControlCommand>([
  'FORWARD',
  'BACKWARD',
  'LEFT',
  'RIGHT',
  'STOP',
  'PIVOT_LEFT',
  'PIVOT_RIGHT',
  'FORWARD_LEFT',
  'FORWARD_RIGHT',
  'BACKWARD_LEFT',
  'BACKWARD_RIGHT',
  'HORN_TRIGGER',
  'LIGHT_ON',
  'LIGHT_OFF',
  'LIGHT_TOGGLE',
]);

const FORWARD_COMMANDS = new Set<ControlCommand>([
  'FORWARD',
  'FORWARD_LEFT',
  'FORWARD_RIGHT',
]);

export class ControlManagerService {
  private mode: ControlMode = 'MANUAL';
  private activeController: ActiveControllerType = 'BLUETOOTH_CONTROLLER';
  private lastCommand: ControlManagerStatus['lastCommand'] = null;
  private isEmergencyStopped = false;
  private stopReason: string | null = null;
  private watchdogTimer: NodeJS.Timeout | null = null;
  private readonly deadmanTimeoutMs = 1200; // Matches ESP32 1200ms Dead-Man watchdog
  private statusListeners: Set<(status: ControlManagerStatus) => void> = new Set();

  constructor() {
    logger.info({ mode: this.mode, controller: this.activeController }, 'ControlManagerService initialized');
  }

  /**
   * Set authoritative control mode with safe stop arbitration.
   */
  public async setMode(newMode: ControlMode, reason = 'Operator mode switch'): Promise<ControlManagerStatus> {
    if (newMode === this.mode) {
      return this.getStatus();
    }

    logger.warn({ from: this.mode, to: newMode, reason }, 'Arbitration mode switch initiated');

    // 1. Immediately halt previous motions
    try {
      await this.stopCar(`MODE_SWITCH_${newMode}`);
    } catch {
      // Continue mode switch even if stop acknowledgement fails
    }

    // 2. Clear previous watchdog
    this.clearWatchdog();

    // 3. Commit new authoritative mode
    this.mode = newMode;
    this.activeController = newMode === 'AUTOMATIC' ? 'AI_AUTOPILOT' : 'BLUETOOTH_CONTROLLER';
    this.isEmergencyStopped = false;
    this.stopReason = null;

    // 4. Synchronize mode with ESP32 firmware
    try {
      await deviceClient.setMode(newMode);
    } catch {
      // Non-blocking sync
    }

    logger.info({ mode: this.mode, controller: this.activeController }, 'Authoritative control mode active');

    const status = this.getStatus();
    this.notifyListeners(status);
    return status;
  }

  public async activateAutomatic(reason = 'AI Autopilot engaged'): Promise<ControlManagerStatus> {
    return this.setMode('AUTOMATIC', reason);
  }

  public async activateManual(reason = 'Manual Bluetooth controller engaged'): Promise<ControlManagerStatus> {
    return this.setMode('MANUAL', reason);
  }

  /**
   * Authoritative command processor & safety arbiter.
   */
  public async handleCommand(request: ControlCommandRequest): Promise<{ status: 'dispatched' | 'rejected'; cmd: ControlCommand; pwm?: number }> {
    // 1. Normalize and resolve command verb
    const rawCmd = (request.cmd || '').trim();
    let resolvedCmd: ControlCommand;

    if (SPP_MAP[rawCmd]) {
      resolvedCmd = SPP_MAP[rawCmd];
    } else {
      const upper = rawCmd.toUpperCase() as ControlCommand;
      if (!VALID_COMMANDS.has(upper)) {
        throw new ValidationError(`Unknown control command: '${request.cmd}'`);
      }
      resolvedCmd = upper;
    }

    // 2. Validate PWM boundaries
    let effectivePwm = request.pwm;
    if (effectivePwm !== undefined) {
      if (typeof effectivePwm !== 'number' || effectivePwm < 0 || effectivePwm > 255 || Number.isNaN(effectivePwm)) {
        throw new ValidationError(`Invalid PWM value: ${request.pwm}. Must be between 0 and 255.`);
      }
    }

    // 3. Stale Command Timestamp Check (max 2500ms latency freshness)
    if (request.timestamp) {
      const cmdTime = new Date(request.timestamp).getTime();
      if (!Number.isNaN(cmdTime)) {
        const ageMs = Date.now() - cmdTime;
        if (ageMs > 2500) {
          logger.warn({ ageMs, cmd: resolvedCmd }, 'Rejected stale control command');
          throw new ValidationError(`Command timestamp is too old (${ageMs}ms > 2500ms threshold)`);
        }
      }
    }

    // 4. CONTROL ARBITRATION GATEKEEPER
    // Privileged STOP: Always permitted regardless of mode or source
    if (resolvedCmd === 'STOP') {
      await this.stopCar(request.source === 'AI' ? 'AI_AUTOPILOT_STOP' : 'OPERATOR_STOP');
      return { status: 'dispatched', cmd: 'STOP', pwm: 0 };
    }

    // Source vs. Active Mode arbitration check
    if (this.mode === 'AUTOMATIC') {
      if (request.source === 'BLUETOOTH') {
        logger.warn({ source: request.source, mode: this.mode, cmd: resolvedCmd }, 'Arbitration lock: Bluetooth command rejected in Automatic Mode');
        throw new ControlArbitrationError('Bluetooth command rejected: Vehicle is in AUTOMATIC (AI) Mode. Switch to Manual mode first.');
      }
    } else if (this.mode === 'MANUAL') {
      if (request.source === 'AI') {
        logger.warn({ source: request.source, mode: this.mode, cmd: resolvedCmd }, 'Arbitration lock: AI command rejected in Manual Mode');
        throw new ControlArbitrationError('AI Autopilot command rejected: Vehicle is in MANUAL (Bluetooth) Mode.');
      }
    }

    // 5. Environmental & Safety Checks
    const latest = telemetryStore.getLatest();

    // Check Quiet Zone Horn Suppression & Exclusive Bluetooth Manual Mode Rule
    if (resolvedCmd === 'HORN_TRIGGER') {
      if (this.mode !== 'MANUAL' || request.source !== 'BLUETOOTH') {
        logger.warn({ source: request.source, mode: this.mode }, 'Horn actuation rejected: strictly restricted to Manual Mode via Bluetooth Controller');
        throw new ControlArbitrationError('Horn/buzzer actuation is strictly restricted to Manual Mode via Bluetooth Controller.');
      }
      if (latest?.geofence.isHornBlocked) {
        throw new GeofenceViolationError('Horn activation');
      }
      await deviceClient.sendHorn(true);
      this.recordCommand(request.source, resolvedCmd, effectivePwm);
      return { status: 'dispatched', cmd: resolvedCmd };
    }

    // Check Lights
    if (resolvedCmd === 'LIGHT_ON' || resolvedCmd === 'LIGHT_OFF' || resolvedCmd === 'LIGHT_TOGGLE') {
      const activate = resolvedCmd === 'LIGHT_ON' ? true : resolvedCmd === 'LIGHT_OFF' ? false : !(latest ? false : true);
      await deviceClient.sendLight(activate);
      this.recordCommand(request.source, resolvedCmd, effectivePwm);
      return { status: 'dispatched', cmd: resolvedCmd };
    }

    // Sonar & Proximity Auto-Brake (Safe Distance Interlock < 20cm)
    if (latest && latest.ultrasonic.distanceCm < 20 && FORWARD_COMMANDS.has(resolvedCmd)) {
      logger.warn({ distanceCm: latest.ultrasonic.distanceCm, cmd: resolvedCmd }, 'Obstacle auto-brake triggered: Proximity < 20cm');
      await this.stopCar('SONAR_OBSTACLE_INTERLOCK');
      throw new ValidationError(`Movement blocked: Obstacle detected within ${latest.ultrasonic.distanceCm}cm`);
    }

    // Geofence Speed Clamping
    if (latest?.geofence.insideRestrictedZone && effectivePwm && effectivePwm > 100) {
      effectivePwm = 100;
    }

    // 6. Dispatch command to Hardware MCU
    try {
      await deviceClient.sendControl(resolvedCmd, effectivePwm);
    } catch (mcuErr) {
      logger.warn({ cmd: resolvedCmd, pwm: effectivePwm, error: (mcuErr as Error).message }, 'Physical MCU dispatch notice (MCU offline on Wi-Fi)');
    }
    this.isEmergencyStopped = false;
    this.stopReason = null;
    this.recordCommand(request.source, resolvedCmd, effectivePwm);

    // 7. Refresh 1200ms Dead-Man Watchdog
    this.armWatchdog();

    return { status: 'dispatched', cmd: resolvedCmd, pwm: effectivePwm };
  }

  /**
   * Safely stop the vehicle immediately.
   */
  public async stopCar(reason = 'EMERGENCY_STOP'): Promise<void> {
    this.clearWatchdog();
    this.isEmergencyStopped = true;
    this.stopReason = reason;

    try {
      await deviceClient.sendControl('STOP', 0);
    } catch {
      // Non-fatal if physical device is currently offline
    }

    this.recordCommand('SYSTEM', 'STOP', 0);
    logger.warn({ reason }, '🛑 Car emergency stopped');
  }

  /**
   * Record command history and trigger status broadcast.
   */
  private recordCommand(source: ControlSource, cmd: ControlCommand, pwm?: number): void {
    const timestamp = new Date().toISOString();
    this.lastCommand = { source, cmd, pwm, timestamp };
    this.notifyListeners(this.getStatus());
  }

  /**
   * Dead-Man Safety Watchdog timer arming.
   */
  private armWatchdog(): void {
    this.clearWatchdog();
    this.watchdogTimer = setTimeout(async () => {
      logger.warn('Dead-Man Watchdog triggered: 1200ms without control command. Halting motors.');
      await this.stopCar('DEADMAN_COMMAND_TIMEOUT');
    }, this.deadmanTimeoutMs);
  }

  private clearWatchdog(): void {
    if (this.watchdogTimer) {
      clearTimeout(this.watchdogTimer);
      this.watchdogTimer = null;
    }
  }

  /**
   * Query full control system status snapshot.
   */
  public getStatus(): ControlManagerStatus {
    const health = deviceClient.getHealth();
    return {
      mode: this.mode,
      activeController: this.activeController,
      carConnected: health.isOnline,
      bluetoothConnected: true,
      aiConnected: true,
      lastCommand: this.lastCommand,
      lastCommandTimestamp: this.lastCommand?.timestamp || null,
      isEmergencyStopped: this.isEmergencyStopped,
      stopReason: this.stopReason,
      watchdogActive: this.watchdogTimer !== null,
      timestamp: new Date().toISOString(),
    };
  }

  /**
   * Status change listener subscription.
   */
  public subscribe(listener: (status: ControlManagerStatus) => void): () => void {
    this.statusListeners.add(listener);
    return () => {
      this.statusListeners.delete(listener);
    };
  }

  private notifyListeners(status: ControlManagerStatus): void {
    for (const listener of this.statusListeners) {
      try {
        listener(status);
      } catch (err) {
        logger.error({ err }, 'Error in ControlManager listener');
      }
    }
  }
}

/** Singleton export */
export const controlManager = new ControlManagerService();
