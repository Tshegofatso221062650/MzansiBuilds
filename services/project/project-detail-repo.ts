import { z } from 'zod';

import { supabase } from '@/services/supabase/supabase-client';
import type { FeedOwnerSnippet, ProjectRow, ProjectStage } from '@/types/project';

const projectStageSchema = z.enum(['Idea', 'MVP', 'Scaling', 'Completed']);

const projectRowSchema = z.object({
  id: z.string(),
  owner_id: z.string(),
  title: z.string(),
  description: z.string(),
  tech_stack: z.array(z.string()),
  stage: projectStageSchema,
  support_needed: z.string().nullable(),
  completed_at: z.string().nullable(),
  created_at: z.string(),
  updated_at: z.string(),
});

const ownerSnippetSchema = z.object({
  id: z.string(),
  username: z.string(),
  avatar_path: z.string().nullable(),
});

export interface ProjectDetail {
  project: ProjectRow;
  owner: FeedOwnerSnippet | null;
}

export async function fetchProjectDetail(projectId: string): Promise<ProjectDetail | null> {
  const { data: project, error: pErr } = await supabase
    .from('projects')
    .select('*')
    .eq('id', projectId)
    .maybeSingle();

  if (pErr) throw pErr;
  if (!project) return null;

  const parsedProject = projectRowSchema.parse(project);

  const { data: owner, error: oErr } = await supabase
    .from('users')
    .select('id, username, avatar_path')
    .eq('id', parsedProject.owner_id)
    .maybeSingle();

  if (oErr) throw oErr;

  return {
    project: parsedProject,
    owner: owner ? ownerSnippetSchema.parse(owner) : null,
  };
}

export async function updateProjectStage(
  ownerId: string,
  projectId: string,
  stage: ProjectStage,
): Promise<ProjectRow> {
  const completedAt = stage === 'Completed' ? new Date().toISOString() : null;

  const { data, error } = await supabase
    .from('projects')
    .update({
      stage,
      completed_at: completedAt,
      updated_at: new Date().toISOString(),
    })
    .eq('id', projectId)
    .eq('owner_id', ownerId)
    .select('*')
    .single();

  if (error) throw error;
  return projectRowSchema.parse(data);
}
