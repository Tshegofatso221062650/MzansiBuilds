import { z } from 'zod';

export const createMilestoneInputSchema = z.object({
  title: z.string().min(2).max(120),
  description: z.string().min(1).max(5000),
  /** ISO date string YYYY-MM-DD (stored as start-of-day UTC) */
  occurredOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

export type CreateMilestoneInput = z.infer<typeof createMilestoneInputSchema>;
