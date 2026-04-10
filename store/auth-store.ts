import { create } from 'zustand';

import type { Session } from '@supabase/supabase-js';

import { supabase } from '@/services/supabase/supabase-client';

export interface AuthState {
  session: Session | null;
  isBootstrapping: boolean;
  bootstrap: () => Promise<void>;
  signOut: () => Promise<void>;
}

let authListenerRegistered = false;

export const useAuthStore = create<AuthState>((set) => ({
  session: null,
  isBootstrapping: true,
  bootstrap: async () => {
    const {
      data: { session },
      error,
    } = await supabase.auth.getSession();
    if (error) throw error;

    set({ session, isBootstrapping: false });

    if (!authListenerRegistered) {
      authListenerRegistered = true;
      supabase.auth.onAuthStateChange((_event, nextSession) => {
        set({ session: nextSession, isBootstrapping: false });
      });
    }
  },
  signOut: async () => {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
    // Don't rely solely on the auth state listener firing.
    set({ session: null, isBootstrapping: false });
  },
}));

