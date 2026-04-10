import { z } from 'zod';

export const raiseHandInputSchema = z.object({
  message: z.string().max(500).optional(),
});

export type RaiseHandInput = z.infer<typeof raiseHandInputSchema>;
