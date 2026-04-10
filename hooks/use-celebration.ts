import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';

import { celebrationKey } from '@/hooks/query-keys';
import { fetchCelebrationWall } from '@/services/celebration/celebration-repo';
import { supabase } from '@/services/supabase/supabase-client';

export function useCelebrationWall() {
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: celebrationKey,
    queryFn: fetchCelebrationWall,
  });

  useEffect(() => {
    const channel = supabase
      .channel('celebration-wall')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'projects' },
        () => {
          void queryClient.invalidateQueries({ queryKey: celebrationKey });
        },
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [queryClient]);

  return query;
}
