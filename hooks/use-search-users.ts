import { useQuery } from '@tanstack/react-query';

import { searchUsers } from '@/services/profile/profile-repo';

export function useSearchUsers(query: string) {
  return useQuery({
    queryKey: ['search-users', query],
    queryFn: () => searchUsers(query),
    enabled: query.trim().length >= 2,
  });
}
