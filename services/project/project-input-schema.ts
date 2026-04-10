import { z } from 'zod';

const projectStageSchema = z.enum(['Idea', 'MVP', 'Scaling', 'Completed']);

export const createProjectInputSchema = z.object({
  title: z.string().min(2).max(120),
  description: z.string().min(10).max(5000),
  techStack: z.array(z.string().min(1)).min(1).max(30),
  stage: projectStageSchema,
  supportNeeded: z.string().max(500).optional(),
});

export type CreateProjectInput = z.infer<typeof createProjectInputSchema>;
