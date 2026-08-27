import { z } from 'zod';

export const SafetyConfigurationSchema = z.object({
  botId: z.string().default('BOT_01'),
  ultrasonicThresholdCm: z.number().min(5).max(100).default(20),
  aiBrakeDistanceM: z.number().min(0.2).max(3.0).default(0.5),
  maxGlobalPwm: z.number().int().min(50).max(255).default(255),
  autoBrakeEnabled: z.boolean().default(true),
  geofenceEnforcementEnabled: z.boolean().default(true),
  hornQuietZoneMuteEnabled: z.boolean().default(true),
  updatedAt: z.string().optional(),
});

export type SafetyConfigurationDTO = z.infer<typeof SafetyConfigurationSchema>;
