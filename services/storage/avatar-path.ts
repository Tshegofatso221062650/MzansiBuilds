/** Bucket name — create in Supabase Dashboard → Storage with matching RLS policies. */
export const AVATAR_BUCKET = 'avatars';

export function getAvatarObjectPath(userId: string): string {
  return `${userId}/avatar.jpg`;
}
