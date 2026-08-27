import { z } from 'zod';

export const GPSDataSchema = z.object({
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  altitude: z.number().default(0),
  speedKmh: z.number().min(0).default(0),
  satellites: z.number().int().min(0).default(0),
  hdop: z.number().min(0).default(1.0),
  hasFix: z.boolean().default(false),
  headingDeg: z.number().min(0).max(360).optional(),
});

export const MotorDirectionSchema = z.enum([
  'FORWARD',
  'BACKWARD',
  'LEFT',
  'RIGHT',
  'STOP',
  'PIVOT_LEFT',
  'PIVOT_RIGHT',
]);

export const MotorDataSchema = z.object({
  leftPWM: z.number().int().min(0).max(255),
  rightPWM: z.number().int().min(0).max(255),
  direction: MotorDirectionSchema,
});

export const UltrasonicDataSchema = z.object({
  distanceCm: z.number().min(0),
  isObstacleDetected: z.boolean(),
});

export const IRProximityDataSchema = z.object({
  frontLeft: z.boolean(),
  frontRight: z.boolean(),
  rearLeft: z.boolean(),
  rearRight: z.boolean(),
});

export const EnvironmentDataSchema = z.object({
  temperatureC: z.number(),
  humidityPercent: z.number().min(0).max(100),
});

export const BatteryDataSchema = z.object({
  voltageV: z.number().min(0).max(20),
  percentEstimate: z.number().min(0).max(100),
});

export const GeofenceStatusSchema = z.object({
  insideRestrictedZone: z.boolean(),
  nearestZoneName: z.string(),
  distanceToZoneM: z.number().min(0),
  isHornBlocked: z.boolean(),
});

export const SystemStatusSchema = z.object({
  uptimeMs: z.number().int().min(0),
  freeHeapBytes: z.number().int().min(0),
  wifiRssiDbm: z.number().int(),
});

export const TelemetrySnapshotSchema = z.object({
  botId: z.string().min(1),
  timestamp: z.string().datetime({ offset: true }).or(z.string()),
  gps: GPSDataSchema,
  motors: MotorDataSchema,
  ultrasonic: UltrasonicDataSchema,
  ir: IRProximityDataSchema,
  environment: EnvironmentDataSchema,
  battery: BatteryDataSchema,
  geofence: GeofenceStatusSchema,
  system: SystemStatusSchema,
});

export type TelemetrySnapshotDTO = z.infer<typeof TelemetrySnapshotSchema>;
