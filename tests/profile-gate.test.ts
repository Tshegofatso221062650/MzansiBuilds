import { getProfileGateRedirect } from '@/features/onboarding/profile-gate';

describe('profile gate', () => {
  it('returns null while bootstrapping', () => {
    expect(
      getProfileGateRedirect({
        isBootstrapping: true,
        hasSession: false,
        hasProfile: false,
        isProfileLoading: false,
      }),
    ).toBeNull();
  });

  it('redirects to auth when no session', () => {
    expect(
      getProfileGateRedirect({
        isBootstrapping: false,
        hasSession: false,
        hasProfile: false,
        isProfileLoading: false,
      }),
    ).toBe('/(auth)');
  });

  it('returns null while profile is loading (signed in)', () => {
    expect(
      getProfileGateRedirect({
        isBootstrapping: false,
        hasSession: true,
        hasProfile: false,
        isProfileLoading: true,
      }),
    ).toBeNull();
  });

  it('redirects to onboarding when session exists but profile missing', () => {
    expect(
      getProfileGateRedirect({
        isBootstrapping: false,
        hasSession: true,
        hasProfile: false,
        isProfileLoading: false,
      }),
    ).toBe('/(onboarding)/profile');
  });

  it('redirects to tabs when session and profile exist', () => {
    expect(
      getProfileGateRedirect({
        isBootstrapping: false,
        hasSession: true,
        hasProfile: true,
        isProfileLoading: false,
      }),
    ).toBe('/(tabs)');
  });
});

