import { supabase } from '@/services/supabase/supabase-client';
import { AVATAR_BUCKET, getAvatarObjectPath } from '@/services/storage/avatar-path';

/**
 * Uploads a local image URI to Supabase Storage and returns the object path to store in `users.avatar_path`.
 */
export async function uploadAvatarFromUri(
  userId: string,
  localUri: string,
  mimeType: string,
): Promise<string> {
  const objectPath = getAvatarObjectPath(userId);

  const response = await fetch(localUri);
  const arrayBuffer = await response.arrayBuffer();

  const { error } = await supabase.storage
    .from(AVATAR_BUCKET)
    .upload(objectPath, arrayBuffer, {
      contentType: mimeType,
      upsert: true,
    });

  if (error) throw error;

  return objectPath;
}

export function getAvatarPublicUrl(objectPath: string): string {
  const { data } = supabase.storage.from(AVATAR_BUCKET).getPublicUrl(objectPath);
  return data.publicUrl;
}
