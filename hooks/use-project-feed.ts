import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';

import { fetchProjectFeed, fetchProjectFeedFiltered } from '@/services/project/project-repo';
import { supabase } from '@/services/supabase/supabase-client';
import type { ProjectStage } from '@/types/project';

export const FEED_QUERY_KEY = ['project-feed'] as const;

export function useProjectFeed(filters?: { stage?: ProjectStage; techStack?: string }) {
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: filters ? ['project-feed', filters] : FEED_QUERY_KEY,
    queryFn: filters ? () => fetchProjectFeedFiltered(filters) : fetchProjectFeed,
  });

  useEffect(() => {
    // Use a unique channel name to avoid conflicts on re-renders
    const channelName = `project-feed-realtime-${Date.now()}`;
    const channel = supabase
      .channel(channelName)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'projects' },
        () => {
          void queryClient.invalidateQueries({ queryKey: FEED_QUERY_KEY });
        },
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'milestones' },
        () => {
          void queryClient.invalidateQueries({ queryKey: FEED_QUERY_KEY });
        },
      )
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          console.log(`[realtime] Subscribed to ${channelName}`);
        }
      });

    return () => {
      void supabase.removeChannel(channel);
      console.log(`[realtime] Unsubscribed from ${channelName}`);
    };
  }, [queryClient]);

  return query;
}
