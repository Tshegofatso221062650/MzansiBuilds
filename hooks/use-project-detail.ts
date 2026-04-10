import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';

import { celebrationKey, milestonesKey, projectDetailKey } from '@/hooks/query-keys';
import { FEED_QUERY_KEY } from '@/hooks/use-project-feed';
import { fetchProjectDetail, updateProjectStage } from '@/services/project/project-detail-repo';
import { deleteProject } from '@/services/project/project-repo';
import { supabase } from '@/services/supabase/supabase-client';
import type { ProjectStage } from '@/types/project';

export function useProjectDetail(projectId: string | undefined) {
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: projectId ? projectDetailKey(projectId) : ['project-detail', ''],
    enabled: !!projectId,
    queryFn: () => fetchProjectDetail(projectId!),
  });

  useEffect(() => {
    if (!projectId) return;

    const channel = supabase
      .channel(`project-row-${projectId}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'projects',
          filter: `id=eq.${projectId}`,
        },
        () => {
          void queryClient.invalidateQueries({ queryKey: projectDetailKey(projectId) });
          void queryClient.invalidateQueries({ queryKey: FEED_QUERY_KEY });
          void queryClient.invalidateQueries({ queryKey: celebrationKey });
        },
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [projectId, queryClient]);

  return query;
}

export function useUpdateProjectStage(projectId: string | undefined, ownerId: string | null) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (stage: ProjectStage) => {
      if (!projectId || !ownerId) throw new Error('Not allowed');
      return updateProjectStage(ownerId, projectId, stage);
    },
    onSuccess: async () => {
      if (!projectId) return;
      await queryClient.invalidateQueries({ queryKey: projectDetailKey(projectId) });
      await queryClient.invalidateQueries({ queryKey: FEED_QUERY_KEY });
      await queryClient.invalidateQueries({ queryKey: milestonesKey(projectId) });
      await queryClient.invalidateQueries({ queryKey: celebrationKey });
    },
  });
}

export function useDeleteProject(projectId: string | undefined, ownerId: string | null) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      if (!projectId) throw new Error('Project ID is required');
      return deleteProject(projectId);
    },
    onSuccess: async () => {
      if (projectId) {
        await queryClient.invalidateQueries({ queryKey: projectDetailKey(projectId) });
      }
      await queryClient.invalidateQueries({ queryKey: FEED_QUERY_KEY });
      await queryClient.invalidateQueries({ queryKey: celebrationKey });
    },
  });
}
