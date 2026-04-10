import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';

import { milestonesKey } from '@/hooks/query-keys';
import { FEED_QUERY_KEY } from '@/hooks/use-project-feed';
import type { CreateMilestoneInput } from '@/services/milestones/milestone-input-schema';
import { fetchMilestonesForProject, insertMilestone } from '@/services/milestones/milestone-repo';
import { supabase } from '@/services/supabase/supabase-client';

export function useMilestones(projectId: string | undefined) {
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: projectId ? milestonesKey(projectId) : ['milestones', ''],
    enabled: !!projectId,
    queryFn: () => fetchMilestonesForProject(projectId!),
  });

  useEffect(() => {
    if (!projectId) return;

    const channel = supabase
      .channel(`milestones-${projectId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'milestones',
          filter: `project_id=eq.${projectId}`,
        },
        () => {
          void queryClient.invalidateQueries({ queryKey: milestonesKey(projectId) });
          void queryClient.invalidateQueries({ queryKey: FEED_QUERY_KEY });
        },
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [projectId, queryClient]);

  const addMilestone = useMutation({
    mutationFn: async ({ userId, input }: { userId: string; input: CreateMilestoneInput }) => {
      if (!projectId) throw new Error('Missing project');
      return insertMilestone(projectId, userId, input);
    },
    onSuccess: async () => {
      if (!projectId) return;
      await queryClient.invalidateQueries({ queryKey: milestonesKey(projectId) });
      await queryClient.invalidateQueries({ queryKey: FEED_QUERY_KEY });
    },
  });

  const deleteMilestoneMutation = useMutation({
    mutationFn: async ({ milestoneId, userId }: { milestoneId: string; userId: string }) => {
      if (!projectId) throw new Error('Missing project');
      return deleteMilestone(milestoneId, projectId, userId);
    },
    onSuccess: async () => {
      if (!projectId) return;
      await queryClient.invalidateQueries({ queryKey: milestonesKey(projectId) });
      await queryClient.invalidateQueries({ queryKey: FEED_QUERY_KEY });
    },
  });

  return {
    ...query,
    addMilestone: addMilestone.mutateAsync,
    isAdding: addMilestone.isPending,
    deleteMilestone: deleteMilestoneMutation.mutateAsync,
    isDeleting: deleteMilestoneMutation.isPending,
  };
}
