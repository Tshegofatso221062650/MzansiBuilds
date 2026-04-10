import { useQuery } from '@tanstack/react-query';

import { fetchMyProfile } from '@/services/profile/profile-repo';

export function useMyProfile(userId: string | null) {
  return useQuery({
    queryKey: ['my-profile', userId],
    enabled: !!userId,
    queryFn: async () => {
      if (!userId) return null;
      return fetchMyProfile(userId);
    },
  });
}

