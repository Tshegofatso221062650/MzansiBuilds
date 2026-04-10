import { z } from 'zod';

import { createProjectInputSchema, type CreateProjectInput } from '@/services/project/project-input-schema';
import { supabase } from '@/services/supabase/supabase-client';
import type { FeedItem, FeedOwnerSnippet, MilestoneRow, ProjectRow, ProjectStage } from '@/types/project';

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

const milestoneRowSchema = z.object({
  id: z.string(),
  project_id: z.string(),
  author_id: z.string(),
  title: z.string(),
  description: z.string(),
  occurred_at: z.string(),
  created_at: z.string(),
});

const ownerSnippetSchema = z.object({
  id: z.string(),
  username: z.string(),
  avatar_path: z.string().nullable(),
});

export async function createProject(ownerId: string, input: CreateProjectInput): Promise<ProjectRow> {
  const parsed = createProjectInputSchema.parse(input);

  const { data, error } = await supabase
    .from('projects')
    .insert({
      owner_id: ownerId,
      title: parsed.title,
      description: parsed.description,
      tech_stack: parsed.techStack,
      stage: parsed.stage as ProjectStage,
      support_needed: parsed.supportNeeded?.trim() ? parsed.supportNeeded.trim() : null,
    })
    .select('*')
    .single();

  if (error) throw error;
  return projectRowSchema.parse(data);
}

export async function deleteProject(projectId: string): Promise<void> {
  console.log('deleteProject called with:', { projectId });
  
  // Get the current session to verify the user is authenticated
  const { data: { session }, error: sessionError } = await supabase.auth.getSession();
  if (sessionError) {
    console.error('Session error:', sessionError);
    throw sessionError;
  }
  if (!session?.user) {
    console.error('User not authenticated - no session found');
    throw new Error('User not authenticated');
  }
  
  console.log('Deleting project:', projectId, 'authenticated as:', session.user.id);
  
  const { data, error } = await supabase
    .from('projects')
    .delete()
    .eq('id', projectId)
    .eq('owner_id', session.user.id)
    .select();

  if (error) {
    console.error('deleteProject error:', error);
    throw error;
  }
  
  console.log('deleteProject succeeded, deleted rows:', data?.length);
  
  if (!data || data.length === 0) {
    console.error('No rows deleted - project might not exist or user is not the owner');
    throw new Error('Failed to delete project - no matching project found or you are not the owner');
  }
}

/**
 * Feed: all projects with owner snippet and latest milestone (by occurred_at, then created_at).
 */
export async function fetchProjectFeed(): Promise<FeedItem[]> {
  const { data: projects, error: projectsError } = await supabase
    .from('projects')
    .select('*')
    .order('updated_at', { ascending: false });

  if (projectsError) throw projectsError;
  if (!projects || projects.length === 0) return [];

  const parsedProjects = projects.map((p) => projectRowSchema.parse(p));
  const ownerIds = [...new Set(parsedProjects.map((p) => p.owner_id))];

  const { data: owners, error: ownersError } = await supabase
    .from('users')
    .select('id, username, avatar_path')
    .in('id', ownerIds);

  if (ownersError) throw ownersError;

  const ownerMap = new Map<string, FeedOwnerSnippet>();
  for (const row of owners ?? []) {
    ownerMap.set(row.id, ownerSnippetSchema.parse(row));
  }

  const projectIds = parsedProjects.map((p) => p.id);
  const { data: milestones, error: milestonesError } = await supabase
    .from('milestones')
    .select('*')
    .in('project_id', projectIds);

  if (milestonesError) throw milestonesError;

  const parsedMilestones = (milestones ?? []).map((raw) => milestoneRowSchema.parse(raw));
  parsedMilestones.sort((a, b) => {
    const byDate = new Date(b.occurred_at).getTime() - new Date(a.occurred_at).getTime();
    if (byDate !== 0) return byDate;
    return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
  });

  const latestByProject = new Map<string, MilestoneRow>();
  for (const m of parsedMilestones) {
    if (!latestByProject.has(m.project_id)) latestByProject.set(m.project_id, m);
  }

  return parsedProjects.map((project) => ({
    project,
    owner: ownerMap.get(project.owner_id) ?? null,
    latestMilestone: latestByProject.get(project.id) ?? null,
  }));
}

export async function fetchProjectFeedFiltered(filters: {
  stage?: ProjectStage;
  techStack?: string;
}): Promise<FeedItem[]> {
  let query = supabase.from('projects').select('*');

  if (filters.stage) {
    query = query.eq('stage', filters.stage);
  }

  if (filters.techStack) {
    query = query.contains('tech_stack', [filters.techStack]);
  }

  const { data: projects, error: projectsError } = await query.order('updated_at', { ascending: false });

  if (projectsError) throw projectsError;
  if (!projects || projects.length === 0) return [];

  const parsedProjects = projects.map((p) => projectRowSchema.parse(p));
  const ownerIds = [...new Set(parsedProjects.map((p) => p.owner_id))];

  const { data: owners, error: ownersError } = await supabase
    .from('users')
    .select('id, username, avatar_path')
    .in('id', ownerIds);

  if (ownersError) throw ownersError;

  const ownerMap = new Map<string, FeedOwnerSnippet>();
  for (const row of owners ?? []) {
    ownerMap.set(row.id, ownerSnippetSchema.parse(row));
  }

  const projectIds = parsedProjects.map((p) => p.id);
  const { data: milestones, error: milestonesError } = await supabase
    .from('milestones')
    .select('*')
    .in('project_id', projectIds);

  if (milestonesError) throw milestonesError;

  const parsedMilestones = (milestones ?? []).map((raw) => milestoneRowSchema.parse(raw));
  parsedMilestones.sort((a, b) => {
    const byDate = new Date(b.occurred_at).getTime() - new Date(a.occurred_at).getTime();
    if (byDate !== 0) return byDate;
    return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
  });

  const latestByProject = new Map<string, MilestoneRow>();
  for (const m of parsedMilestones) {
    if (!latestByProject.has(m.project_id)) latestByProject.set(m.project_id, m);
  }

  return parsedProjects.map((project) => ({
    project,
    owner: ownerMap.get(project.owner_id) ?? null,
    latestMilestone: latestByProject.get(project.id) ?? null,
  }));
}

export async function fetchProjectsByOwner(ownerId: string): Promise<ProjectRow[]> {
  const { data, error } = await supabase
    .from('projects')
    .select('*')
    .eq('owner_id', ownerId)
    .order('updated_at', { ascending: false });

  if (error) throw error;
  if (!data) return [];

  return data.map((p) => projectRowSchema.parse(p));
}
