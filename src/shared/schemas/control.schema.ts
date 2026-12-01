import { z } from 'zod';

export const ControlModeSchema = z.enum(['AUTOMATIC', 'MANUAL']);

export const ControlSourceSchema = z.enum(['AI', 'WIFI', 'BLUETOOTH', 'SYSTEM']);

export const ControlCommandSchema = z.enum([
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

export const ControlPayloadSchema = z.object({
  source: ControlSourceSchema,
  cmd: ControlCommandSchema,
  pwm: z.number().int().min(0).max(255).optional(),
  timestamp: z.string().optional(),
  metadata: z.record(z.string(), z.unknown()).optional(),
});

export const SetControlModeSchema = z.object({
  mode: ControlModeSchema,
  reason: z.string().max(200).optional(),
});

export type ControlPayloadInput = z.infer<typeof ControlPayloadSchema>;
export type SetControlModeInput = z.infer<typeof SetControlModeSchema>;
