import { createClient } from '@supabase/supabase-js';
import { Platform } from 'react-native';

import { getAuthStorage } from '@/services/supabase/auth-storage';
import { getPublicEnv } from '@/services/config/public-env';

const { supabaseUrl, supabaseAnonKey } = getPublicEnv();

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    // Web: pick up magic-link / email-confirm tokens from the URL hash
    detectSessionInUrl: Platform.OS === 'web',
    storage: getAuthStorage(),
  },
});

