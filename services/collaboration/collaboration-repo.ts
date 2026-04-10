import { z } from 'zod';

import { raiseHandInputSchema } from '@/services/collaboration/collaboration-input-schema';
import { supabase } from '@/services/supabase/supabase-client';
import type { CollaborationStatus, CollaborationWithUser } from '@/types/interactions';

const collabRowSchema = z.object({
  id: z.string(),
  project_id: z.string(),
  requester_id: z.string(),
  message: z.string(),
  status: z.enum(['pending', 'accepted', 'declined', 'cancelled']),
  created_at: z.string(),
  responded_at: z.string().nullable(),
});

export async function fetchCollaborationRequestsForProject(
  projectId: string,
): Promise<CollaborationWithUser[]> {
  const { data: rows, error } = await supabase
    .from('collaboration_requests')
    .select('*')
    .eq('project_id', projectId)
    .order('created_at', { ascending: false });

  if (error) throw error;
  if (!rows || rows.length === 0) return [];

  const parsed = rows.map((r) => collabRowSchema.parse(r));
  const requesterIds = [...new Set(parsed.map((r) => r.requester_id))];

  const { data: users, error: uErr } = await supabase
    .from('users')
    .select('id, username')
    .in('id', requesterIds);

  if (uErr) throw uErr;

  const nameById = new Map<string, string>();
  for (const u of users ?? []) {
    if (u.id && typeof u.username === 'string') nameById.set(u.id, u.username);
  }

  return parsed.map((r) => ({
    ...r,
    requester_username: nameById.get(r.requester_id) ?? null,
  }));
}

export async function fetchMyRequestForProject(
  projectId: string,
  requesterId: string,
): Promise<CollaborationWithUser | null> {
  const { data, error } = await supabase
    .from('collaboration_requests')
    .select('*')
    .eq('project_id', projectId)
    .eq('requester_id', requesterId)
    .maybeSingle();

  if (error) throw error;
  if (!data) return null;

  const row = collabRowSchema.parse(data);
  const { data: user } = await supabase.from('users').select('username').eq('id', requesterId).maybeSingle();

  return {
    ...row,
    requester_username: user?.username ?? null,
  };
}

export async function insertCollaborationRequest(
  projectId: string,
  requesterId: string,
  input: z.infer<typeof raiseHandInputSchema>,
): Promise<CollaborationWithUser> {
  const parsed = raiseHandInputSchema.parse(input);
  const message = parsed.message?.trim() ?? '';

  const { data, error } = await supabase
    .from('collaboration_requests')
    .insert({
      project_id: projectId,
      requester_id: requesterId,
      message,
      status: 'pending',
    })
    .select('*')
    .single();

  if (error) throw error;

  const row = collabRowSchema.parse(data);
  const { data: user } = await supabase.from('users').select('username').eq('id', requesterId).maybeSingle();

  return {
    ...row,
    requester_username: user?.username ?? null,
  };
}

export async function updateCollaborationStatus(
  requestId: string,
  projectOwnerId: string,
  status: Extract<CollaborationStatus, 'accepted' | 'declined'>,
): Promise<void> {
  const { data: projectRow, error: findErr } = await supabase
    .from('collaboration_requests')
    .select('id, project_id')
    .eq('id', requestId)
    .single();

  if (findErr) throw findErr;

  const { data: project, error: pErr } = await supabase
    .from('projects')
    .select('owner_id')
    .eq('id', projectRow.project_id)
    .single();

  if (pErr) throw pErr;
  if (project.owner_id !== projectOwnerId) throw new Error('Not allowed');

  const { error } = await supabase
    .from('collaboration_requests')
    .update({
      status,
      responded_at: new Date().toISOString(),
    })
    .eq('id', requestId);

  if (error) throw error;
}

export async function cancelCollaborationRequest(requestId: string, requesterId: string): Promise<void> {
  const { error } = await supabase
    .from('collaboration_requests')
    .update({
      status: 'cancelled',
    })
    .eq('id', requestId)
    .eq('requester_id', requesterId);

  if (error) throw error;
}
