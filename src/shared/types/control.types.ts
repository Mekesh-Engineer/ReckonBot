/**
 * Control Domain Types & Authoritative Arbitration Models
 *
 * Defines directional command verbs, control sources, modes, payloads,
 * and status contracts for the ReckonBot dual-mode control system.
 */

/** Authoritative operational modes for the vehicle */
export type ControlMode = 'AUTOMATIC' | 'MANUAL';

/** Origin source issuing the movement command */
export type ControlSource = 'AI' | 'WIFI' | 'BLUETOOTH' | 'SYSTEM';

/** Type of controller currently holding authoritative execution rights */
export type ActiveControllerType = 'AI_AUTOPILOT' | 'WIFI_CONTROLLER' | 'BLUETOOTH_CONTROLLER' | 'NONE';

/** All valid motor and actuator control verbs */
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

/** Standard payload sent to the Authoritative Control Gateway */
export interface ControlPayload {
  source: ControlSource;
  cmd: ControlCommand;
  pwm?: number;       // Target or override PWM (0–255)
  timestamp: string;  // ISO 8601 string for freshness & dead-man validation
  metadata?: Record<string, unknown>;
}

/** Response from the backend after arbitrating/dispatching a control command */
export interface ControlResponse {
  status: 'dispatched' | 'rejected' | 'error';
  cmd: string;
  source?: ControlSource;
  mode?: ControlMode;
  pwm?: number;
  reason?: string;
  timestamp?: string;
}

/** Full health and arbitration status returned by ControlManager */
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

/** Request schema for switching authoritative control mode */
export interface SetControlModeRequest {
  mode: ControlMode;
  reason?: string;
}

/** Mapping of Giristudio "BT Car Controller" SPP characters to domain verbs */
export const BT_SPP_COMMAND_MAP: Record<string, { cmd: ControlCommand; pwm?: number }> = {
  F: { cmd: 'FORWARD' },
  B: { cmd: 'BACKWARD' },
  L: { cmd: 'LEFT' },
  R: { cmd: 'RIGHT' },
  G: { cmd: 'FORWARD_LEFT' },
  H: { cmd: 'FORWARD_RIGHT' },
  I: { cmd: 'BACKWARD_LEFT' },
  J: { cmd: 'BACKWARD_RIGHT' },
  S: { cmd: 'STOP', pwm: 0 },
  Y: { cmd: 'HORN_TRIGGER' },
  U: { cmd: 'LIGHT_ON' },
  u: { cmd: 'LIGHT_OFF' },
  '1': { cmd: 'FORWARD', pwm: 65 },   // ~25%
  '2': { cmd: 'FORWARD', pwm: 130 },  // ~51%
  '3': { cmd: 'FORWARD', pwm: 195 },  // ~76%
  '4': { cmd: 'FORWARD', pwm: 255 },  // 100%
};

/** Reverse mapping: Domain verbs to SPP single-character string */
export const DOMAIN_TO_BT_SPP_MAP: Record<ControlCommand, string> = {
  FORWARD: 'F',
  BACKWARD: 'B',
  LEFT: 'L',
  RIGHT: 'R',
  FORWARD_LEFT: 'G',
  FORWARD_RIGHT: 'H',
  BACKWARD_LEFT: 'I',
  BACKWARD_RIGHT: 'J',
  STOP: 'S',
  PIVOT_LEFT: 'L',
  PIVOT_RIGHT: 'R',
  HORN_TRIGGER: 'Y',
  LIGHT_ON: 'U',
  LIGHT_OFF: 'u',
  LIGHT_TOGGLE: 'U',
};

/** Keyboard mapping for teleoperation */
export interface KeyboardMapping {
  key: string;
  command: ControlCommand;
  label: string;
}

/** Default keyboard bindings for WASD + Space + H + Q/E */
export const DEFAULT_KEY_BINDINGS: KeyboardMapping[] = [
  { key: 'w', command: 'FORWARD', label: 'Forward' },
  { key: 's', command: 'BACKWARD', label: 'Backward' },
  { key: 'a', command: 'LEFT', label: 'Turn Left' },
  { key: 'd', command: 'RIGHT', label: 'Turn Right' },
  { key: ' ', command: 'STOP', label: 'Emergency Stop' },
  { key: 'q', command: 'PIVOT_LEFT', label: 'Pivot Left' },
  { key: 'e', command: 'PIVOT_RIGHT', label: 'Pivot Right' },
  { key: 'h', command: 'HORN_TRIGGER', label: 'Horn' },
];
