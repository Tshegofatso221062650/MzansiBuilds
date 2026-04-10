import { useMutation, useQueryClient } from '@tanstack/react-query';

import type { CreateProjectInput } from '@/services/project/project-input-schema';
import { createProject } from '@/services/project/project-repo';
import { FEED_QUERY_KEY } from '@/hooks/use-project-feed';

export function useCreateProject(userId: string | null) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: CreateProjectInput) => {
      if (!userId) throw new Error('Not authenticated');
      return createProject(userId, input);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: FEED_QUERY_KEY });
    },
  });
}
