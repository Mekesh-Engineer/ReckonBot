import { z } from 'zod';

export const IncidentSeveritySchema = z.enum(['CRITICAL', 'WARNING', 'INFO']);

export const IncidentTypeSchema = z.enum([
  'AUTO_BRAKE',
  'GEOFENCE_BREACH',
  'HORN_SUPPRESSED',
  'SIGNAL_LOSS',
  'BATTERY_LOW',
  'AI_COLLISION_STOP',
]);

export const IncidentTelemetryContextSchema = z.object({
  lat: z.number().optional(),
  lon: z.number().optional(),
  speedKmh: z.number().optional(),
  obstacleDistanceCm: z.number().optional(),
  leftPWM: z.number().optional(),
  rightPWM: z.number().optional(),
  direction: z.string().optional(),
  satellites: z.number().optional(),
  wifiRssiDbm: z.number().optional(),
  zoneName: z.string().optional(),
});

export const IncidentSchema = z.object({
  id: z.string().min(1),
  botId: z.string().min(1),
  timestamp: z.string(),
  isoTimestamp: z.string(),
  type: IncidentTypeSchema,
  severity: IncidentSeveritySchema,
  description: z.string(),
  telemetrySnapshot: IncidentTelemetryContextSchema,
  resolved: z.boolean().default(false),
  resolvedAt: z.string().optional(),
  resolvedBy: z.string().optional(),
});

export type IncidentDTO = z.infer<typeof IncidentSchema>;
