import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';

import { collabKey, myCollabKey } from '@/hooks/query-keys';
import type { RaiseHandInput } from '@/services/collaboration/collaboration-input-schema';
import {
  cancelCollaborationRequest,
  fetchCollaborationRequestsForProject,
  fetchMyRequestForProject,
  insertCollaborationRequest,
  updateCollaborationStatus,
} from '@/services/collaboration/collaboration-repo';
import { supabase } from '@/services/supabase/supabase-client';

export function useCollaboration(projectId: string | undefined, currentUserId: string | null) {
  const queryClient = useQueryClient();

  const listQuery = useQuery({
    queryKey: projectId ? collabKey(projectId) : ['collaboration', ''],
    enabled: !!projectId,
    queryFn: () => fetchCollaborationRequestsForProject(projectId!),
  });

  const myRequestQuery = useQuery({
    queryKey:
      projectId && currentUserId ? myCollabKey(projectId, currentUserId) : ['my-collab', '', ''],
    enabled: !!projectId && !!currentUserId,
    queryFn: () => fetchMyRequestForProject(projectId!, currentUserId!),
  });

  useEffect(() => {
    if (!projectId) return;

    const channel = supabase
      .channel(`collab-${projectId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'collaboration_requests',
          filter: `project_id=eq.${projectId}`,
        },
        () => {
          void queryClient.invalidateQueries({ queryKey: collabKey(projectId) });
          if (currentUserId) {
            void queryClient.invalidateQueries({ queryKey: myCollabKey(projectId, currentUserId) });
          }
        },
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [projectId, currentUserId, queryClient]);

  const raiseHand = useMutation({
    mutationFn: async ({ requesterId, input }: { requesterId: string; input: RaiseHandInput }) => {
      if (!projectId) throw new Error('Missing project');
      return insertCollaborationRequest(projectId, requesterId, input);
    },
    onSuccess: async () => {
      if (!projectId || !currentUserId) return;
      await queryClient.invalidateQueries({ queryKey: collabKey(projectId) });
      await queryClient.invalidateQueries({ queryKey: myCollabKey(projectId, currentUserId) });
    },
  });

  const respond = useMutation({
    mutationFn: async ({
      requestId,
      ownerId,
      status,
    }: {
      requestId: string;
      ownerId: string;
      status: 'accepted' | 'declined';
    }) => updateCollaborationStatus(requestId, ownerId, status),
    onSuccess: async () => {
      if (!projectId) return;
      await queryClient.invalidateQueries({ queryKey: collabKey(projectId) });
    },
  });

  const cancel = useMutation({
    mutationFn: async ({ requestId, requesterId }: { requestId: string; requesterId: string }) => {
      return cancelCollaborationRequest(requestId, requesterId);
    },
    onSuccess: async () => {
      if (!projectId) return;
      await queryClient.invalidateQueries({ queryKey: collabKey(projectId) });
      if (currentUserId) {
        await queryClient.invalidateQueries({ queryKey: myCollabKey(projectId, currentUserId) });
      }
    },
  });

  return {
    requests: listQuery.data ?? [],
    isLoadingRequests: listQuery.isLoading,
    myRequest: myRequestQuery.data ?? null,
    raiseHand: raiseHand.mutateAsync,
    isRaising: raiseHand.isPending,
    respond: respond.mutateAsync,
    isResponding: respond.isPending,
    cancelRequest: cancel.mutateAsync,
    isCancelling: cancel.isPending,
  };
}
