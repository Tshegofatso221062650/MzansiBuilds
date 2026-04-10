import { z } from 'zod';

import { supabase } from '@/services/supabase/supabase-client';
import type { CelebrationItem } from '@/types/interactions';
import type { ProjectRow } from '@/types/project';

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

export async function fetchCelebrationWall(): Promise<CelebrationItem[]> {
  const { data: projects, error: pErr } = await supabase
    .from('projects')
    .select('*')
    .eq('stage', 'Completed')
    .order('completed_at', { ascending: false });

  if (pErr) throw pErr;
  if (!projects || projects.length === 0) return [];

  const parsedProjects = projects
    .map((p) => projectRowSchema.parse(p))
    .filter((p) => p.completed_at != null);
  const ownerIds = [...new Set(parsedProjects.map((p) => p.owner_id))];

  const { data: owners, error: oErr } = await supabase
    .from('users')
    .select('id, username, avatar_path')
    .in('id', ownerIds);

  if (oErr) throw oErr;

  const ownerMap = new Map<string, { id: string; username: string; avatar_path: string | null }>();
  for (const o of owners ?? []) {
    if (o.id && typeof o.username === 'string') {
      ownerMap.set(o.id, {
        id: o.id,
        username: o.username,
        avatar_path: typeof o.avatar_path === 'string' || o.avatar_path === null ? o.avatar_path : null,
      });
    }
  }

  return parsedProjects.map((project) => ({
    project,
    owner: ownerMap.get(project.owner_id) ?? null,
  }));
}
