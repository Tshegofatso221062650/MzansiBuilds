import { useQuery } from '@tanstack/react-query';

import { fetchProjectsByOwner } from '@/services/project/project-repo';

export function useUserProjects(ownerId: string | undefined) {
  return useQuery({
    queryKey: ['user-projects', ownerId],
    queryFn: () => fetchProjectsByOwner(ownerId!),
    enabled: !!ownerId,
  });
}
