import Constants from 'expo-constants';

import type { PublicEnv } from '@/types/env';

interface ExpoExtraShape {
  expoPublic?: Partial<PublicEnv>;
}

function requireString(value: unknown, name: string): string {
  if (typeof value !== 'string' || value.length === 0) throw new Error(`Missing ${name}`);
  return value;
}

export function getPublicEnv(): PublicEnv {
  const extra = (Constants.expoConfig?.extra ?? {}) as ExpoExtraShape;
  const expoPublic = extra.expoPublic ?? {};

  return {
    supabaseUrl: requireString(expoPublic.supabaseUrl, 'EXPO_PUBLIC_SUPABASE_URL'),
    supabaseAnonKey: requireString(expoPublic.supabaseAnonKey, 'EXPO_PUBLIC_SUPABASE_ANON_KEY'),
  };
}

