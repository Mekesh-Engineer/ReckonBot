/**
 * Telemetry Domain Types
 *
 * Defines the complete shape of real-time telemetry data
 * transmitted by the ESP32 DevKit at 500ms intervals.
 */

export interface GPSData {
  latitude: number;
  longitude: number;
  altitude: number;
  speedKmh: number;
  satellites: number;
  hdop: number;
  hasFix: boolean;
  headingDeg?: number;
}

export interface MotorData {
  leftPWM: number;   // 0–255
  rightPWM: number;  // 0–255
  direction: MotorDirection;
}

export type MotorDirection =
  | 'FORWARD'
  | 'BACKWARD'
  | 'LEFT'
  | 'RIGHT'
  | 'STOP'
  | 'PIVOT_LEFT'
  | 'PIVOT_RIGHT';

export interface UltrasonicData {
  distanceCm: number;
  isObstacleDetected: boolean;
}

export interface IRProximityData {
  frontLeft: boolean;
  frontRight: boolean;
  rearLeft: boolean;
  rearRight: boolean;
}

export interface EnvironmentData {
  temperatureC: number;
  humidityPercent: number;
}

export interface BatteryData {
  voltageV: number;         // 3S Li-ion (9.0V–12.6V)
  percentEstimate: number;  // 0–100
}

export interface GeofenceStatus {
  insideRestrictedZone: boolean;
  nearestZoneName: string;
  distanceToZoneM: number;
  isHornBlocked: boolean;
}

export interface SystemStatus {
  uptimeMs: number;
  freeHeapBytes: number;
  wifiRssiDbm: number;
}

/**
 * Complete telemetry snapshot from one ESP32 DevKit transmission.
 */
export interface TelemetrySnapshot {
  botId: string;
  timestamp: string; // ISO 8601
  gps: GPSData;
  motors: MotorData;
  ultrasonic: UltrasonicData;
  ir: IRProximityData;
  environment: EnvironmentData;
  battery: BatteryData;
  geofence: GeofenceStatus;
  system: SystemStatus;
}

/**
 * Connection status for the real-time data pipeline.
 */
export type ConnectionStatus = 'connected' | 'connecting' | 'disconnected' | 'error';
