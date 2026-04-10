import { useQuery } from '@tanstack/react-query';

import { getUserProfile } from '@/services/profile/profile-repo';
import type { UserProfile } from '@/types/profile';

export function useUserProfile(userId: string | undefined) {
  return useQuery({
    queryKey: ['user-profile', userId],
    queryFn: () => getUserProfile(userId!),
    enabled: !!userId,
  });
}
