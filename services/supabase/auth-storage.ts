import { Platform } from 'react-native';

/**
 * Supabase Auth storage that works on native (AsyncStorage), web client (localStorage),
 * and web SSR / static export (no `window` — no-op until hydration).
 */
export function getAuthStorage() {
  if (Platform.OS === 'web') {
    return {
      getItem: (key: string): Promise<string | null> => {
        if (typeof window === 'undefined') return Promise.resolve(null);
        try {
          return Promise.resolve(window.localStorage.getItem(key));
        } catch {
          return Promise.resolve(null);
        }
      },
      setItem: (key: string, value: string): Promise<void> => {
        if (typeof window === 'undefined') return Promise.resolve();
        try {
          window.localStorage.setItem(key, value);
        } catch {
          /* quota / private mode */
        }
        return Promise.resolve();
      },
      removeItem: (key: string): Promise<void> => {
        if (typeof window === 'undefined') return Promise.resolve();
        try {
          window.localStorage.removeItem(key);
        } catch {
          /* ignore */
        }
        return Promise.resolve();
      },
    };
  }

  // Native: avoid loading AsyncStorage in web SSR bundles.
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const mod = require('@react-native-async-storage/async-storage');
  return mod.default as typeof import('@react-native-async-storage/async-storage').default;
}
