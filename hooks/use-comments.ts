import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';

import { commentsKey } from '@/hooks/query-keys';
import { FEED_QUERY_KEY } from '@/hooks/use-project-feed';
import type { CreateCommentInput } from '@/services/comments/comment-input-schema';
import { deleteComment, fetchCommentsForProject, insertComment } from '@/services/comments/comments-repo';
import { supabase } from '@/services/supabase/supabase-client';

export function useComments(projectId: string | undefined) {
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: projectId ? commentsKey(projectId) : ['comments', ''],
    enabled: !!projectId,
    queryFn: () => fetchCommentsForProject(projectId!),
  });

  useEffect(() => {
    if (!projectId) return;

    const channel = supabase
      .channel(`comments-${projectId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'comments',
          filter: `project_id=eq.${projectId}`,
        },
        () => {
          void queryClient.invalidateQueries({ queryKey: commentsKey(projectId) });
          void queryClient.invalidateQueries({ queryKey: FEED_QUERY_KEY });
        },
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [projectId, queryClient]);

  const mutation = useMutation({
    mutationFn: async ({ authorId, input }: { authorId: string; input: CreateCommentInput }) => {
      if (!projectId) throw new Error('Missing project');
      return insertComment(projectId, authorId, input);
    },
    onSuccess: async () => {
      if (!projectId) return;
      await queryClient.invalidateQueries({ queryKey: commentsKey(projectId) });
      await queryClient.invalidateQueries({ queryKey: FEED_QUERY_KEY });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async ({ commentId, authorId }: { commentId: string; authorId: string }) => {
      return deleteComment(commentId, authorId);
    },
    onSuccess: async () => {
      if (!projectId) return;
      await queryClient.invalidateQueries({ queryKey: commentsKey(projectId) });
      await queryClient.invalidateQueries({ queryKey: FEED_QUERY_KEY });
    },
  });

  return { ...query, postComment: mutation.mutateAsync, isPosting: mutation.isPending, deleteComment: deleteMutation.mutateAsync, isDeleting: deleteMutation.isPending };
}
