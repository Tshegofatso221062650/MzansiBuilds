export interface ProfileGateInput {
  isBootstrapping: boolean;
  hasSession: boolean;
  hasProfile: boolean;
  /** True while the `users` row fetch is in flight — prevents onboarding flash after login */
  isProfileLoading: boolean;
}

export type ProfileGateRoute = '/(auth)/login' | '/(onboarding)/profile' | '/(tabs)' | null;

export function getProfileGateRedirect(input: ProfileGateInput): ProfileGateRoute {
  if (input.isBootstrapping) return null;
  if (!input.hasSession) return '/(auth)/login';
  if (input.isProfileLoading) return null;
  if (!input.hasProfile) return '/(onboarding)/profile';
  return '/(tabs)';
}

