import { z } from 'zod';

import { supabase } from '@/services/supabase/supabase-client';
import type { UserProfile } from '@/types/profile';

const profileSchema = z.object({
  id: z.string(),
  username: z.string(),
  bio: z.string(),
  tech_stack: z.array(z.string()),
  avatar_path: z.string().nullable(),
  created_at: z.string(),
  updated_at: z.string(),
});

export const upsertProfileInputSchema = z.object({
  username: z.string().min(3).max(24).regex(/^[a-zA-Z0-9_]+$/),
  bio: z.string().max(280),
  techStack: z.array(z.string().min(1)).max(30),
  avatarPath: z.string().nullable(),
});

export interface UpsertProfileInput extends z.infer<typeof upsertProfileInputSchema> {}

export async function fetchMyProfile(userId: string): Promise<UserProfile | null> {
  const { data, error } = await supabase
    .from('users')
    .select('*')
    .eq('id', userId)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;

  return profileSchema.parse(data);
}

export async function getUserProfile(userId: string): Promise<UserProfile | null> {
  const { data, error } = await supabase
    .from('users')
    .select('*')
    .eq('id', userId)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;

  return profileSchema.parse(data);
}

export async function upsertMyProfile(userId: string, input: UpsertProfileInput): Promise<UserProfile> {
  const parsed = upsertProfileInputSchema.parse(input);

  const { data, error } = await supabase
    .from('users')
    .upsert(
      {
        id: userId,
        username: parsed.username,
        bio: parsed.bio,
        tech_stack: parsed.techStack,
        avatar_path: parsed.avatarPath,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'id' },
    )
    .select('*')
    .single();
  if (error) throw error;

  return profileSchema.parse(data);
}

export async function searchUsers(query: string): Promise<UserProfile[]> {
  if (!query.trim() || query.trim().length < 2) return [];

  const { data, error } = await supabase
    .from('users')
    .select('*')
    .ilike('username', `%${query.trim()}%`)
    .limit(20);

  if (error) throw error;
  if (!data) return [];

  return data.map((user) => profileSchema.parse(user));
}

