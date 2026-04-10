import 'dotenv/config';

import type { ExpoConfig } from 'expo/config';

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing required env var: ${name}`);
  return value;
}

const config: ExpoConfig = {
  name: 'MzansiBuilds',
  slug: 'mzansibuilds',
  scheme: 'mzansibuilds',
  version: '1.0.0',
  orientation: 'portrait',
  userInterfaceStyle: 'automatic',
  icon: './assets/images/icon.png',
  splash: {
    image: './assets/images/splash-icon.png',
    resizeMode: 'contain',
    backgroundColor: '#ffffff',
  },
  android: {
    adaptiveIcon: {
      backgroundColor: '#E6F4FE',
      foregroundImage: './assets/images/android-icon-foreground.png',
      backgroundImage: './assets/images/android-icon-background.png',
      monochromeImage: './assets/images/android-icon-monochrome.png',
    },
    predictiveBackGestureEnabled: false,
  },
  ios: { supportsTablet: true },
  web: {
    bundler: 'metro',
    output: 'static',
    favicon: './assets/images/favicon.png',
  },
  plugins: [
    'expo-router',
    [
      'expo-image-picker',
      {
        photosPermission: 'MzansiBuilds needs access to your photos to set your profile picture.',
      },
    ],
  ],
  experiments: { typedRoutes: true },
  extra: {
    // EXPO_PUBLIC_* are embedded into the bundle (safe for public keys/URLs).
    expoPublic: {
      supabaseUrl: requireEnv('EXPO_PUBLIC_SUPABASE_URL'),
      supabaseAnonKey: requireEnv('EXPO_PUBLIC_SUPABASE_ANON_KEY'),
    },
  },
};

export default config;

