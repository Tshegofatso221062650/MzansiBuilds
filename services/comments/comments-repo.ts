import { z } from 'zod';

import { createCommentInputSchema } from '@/services/comments/comment-input-schema';
import { supabase } from '@/services/supabase/supabase-client';
import type { CommentWithAuthor } from '@/types/interactions';

const commentRowSchema = z.object({
  id: z.string(),
  project_id: z.string(),
  author_id: z.string(),
  body: z.string(),
  created_at: z.string(),
});

export async function fetchCommentsForProject(projectId: string): Promise<CommentWithAuthor[]> {
  const { data: comments, error: cErr } = await supabase
    .from('comments')
    .select('*')
    .eq('project_id', projectId)
    .order('created_at', { ascending: true });

  if (cErr) throw cErr;
  if (!comments || comments.length === 0) return [];

  const parsed = comments.map((c) => commentRowSchema.parse(c));
  const authorIds = [...new Set(parsed.map((c) => c.author_id))];

  const { data: users, error: uErr } = await supabase
    .from('users')
    .select('id, username')
    .in('id', authorIds);

  if (uErr) throw uErr;

  const nameById = new Map<string, string>();
  for (const u of users ?? []) {
    if (u.id && typeof u.username === 'string') nameById.set(u.id, u.username);
  }

  return parsed.map((c) => ({
    ...c,
    author_username: nameById.get(c.author_id) ?? null,
  }));
}

export async function insertComment(
  projectId: string,
  authorId: string,
  input: z.infer<typeof createCommentInputSchema>,
): Promise<CommentWithAuthor> {
  const parsed = createCommentInputSchema.parse(input);

  const { data, error } = await supabase
    .from('comments')
    .insert({
      project_id: projectId,
      author_id: authorId,
      body: parsed.body,
    })
    .select('*')
    .single();

  if (error) throw error;
  const row = commentRowSchema.parse(data);

  const { data: author } = await supabase.from('users').select('username').eq('id', authorId).maybeSingle();

  return {
    ...row,
    author_username: author?.username ?? null,
  };
}

export async function deleteComment(commentId: string, authorId: string): Promise<void> {
  const { error } = await supabase
    .from('comments')
    .delete()
    .eq('id', commentId)
    .eq('author_id', authorId);

  if (error) throw error;
}
