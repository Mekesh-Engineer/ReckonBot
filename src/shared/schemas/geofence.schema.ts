import { z } from 'zod';

export const LatLngSchema = z.object({
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
});

export const CircleZoneShapeSchema = z.object({
  type: z.literal('circle'),
  center: LatLngSchema,
  radiusM: z.number().positive(),
});

export const PolygonZoneShapeSchema = z.object({
  type: z.literal('polygon'),
  points: z.array(LatLngSchema).min(3),
});

export const ZoneShapeSchema = z.discriminatedUnion('type', [
  CircleZoneShapeSchema,
  PolygonZoneShapeSchema,
]);

export const GeoZoneSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  shape: ZoneShapeSchema,
  speedLimitPWM: z.number().int().min(0).max(255).default(100),
  isQuietZone: z.boolean().default(true),
  isRestricted: z.boolean().default(true),
  color: z.string().default('var(--sys-amber)'),
  createdAt: z.string().optional(),
  updatedAt: z.string().optional(),
});

export type GeoZoneDTO = z.infer<typeof GeoZoneSchema>;
