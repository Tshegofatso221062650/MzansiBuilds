import { z } from 'zod';

import { createMilestoneInputSchema } from '@/services/milestones/milestone-input-schema';
import { supabase } from '@/services/supabase/supabase-client';
import type { MilestoneRow } from '@/types/project';

const milestoneRowSchema = z.object({
  id: z.string(),
  project_id: z.string(),
  author_id: z.string(),
  title: z.string(),
  description: z.string(),
  occurred_at: z.string(),
  created_at: z.string(),
});

function occurredOnToIsoUtc(occurredOn: string): string {
  const [y, m, d] = occurredOn.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d, 12, 0, 0)).toISOString();
}

export async function fetchMilestonesForProject(projectId: string): Promise<MilestoneRow[]> {
  const { data, error } = await supabase
    .from('milestones')
    .select('*')
    .eq('project_id', projectId)
    .order('occurred_at', { ascending: false })
    .order('created_at', { ascending: false });

  if (error) throw error;
  return (data ?? []).map((row) => milestoneRowSchema.parse(row));
}

export async function insertMilestone(
  projectId: string,
  userId: string,
  input: z.infer<typeof createMilestoneInputSchema>,
): Promise<MilestoneRow> {
  const parsed = createMilestoneInputSchema.parse(input);

  const { data: project, error: pErr } = await supabase
    .from('projects')
    .select('owner_id')
    .eq('id', projectId)
    .single();

  if (pErr) throw pErr;
  if (project.owner_id !== userId) throw new Error('Only the project owner can add milestones');

  const occurredAt = occurredOnToIsoUtc(parsed.occurredOn);

  const { data, error } = await supabase
    .from('milestones')
    .insert({
      project_id: projectId,
      author_id: userId,
      title: parsed.title,
      description: parsed.description,
      occurred_at: occurredAt,
    })
    .select('*')
    .single();

  if (error) throw error;
  return milestoneRowSchema.parse(data);
}

export async function deleteMilestone(milestoneId: string, projectId: string, userId: string): Promise<void> {
  const { data: project, error: pErr } = await supabase
    .from('projects')
    .select('owner_id')
    .eq('id', projectId)
    .single();

  if (pErr) throw pErr;
  if (project.owner_id !== userId) throw new Error('Only the project owner can delete milestones');

  const { error } = await supabase
    .from('milestones')
    .delete()
    .eq('id', milestoneId)
    .eq('project_id', projectId);

  if (error) throw error;
}
