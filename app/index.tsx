import React from 'react';
import { ActivityIndicator, View } from 'react-native';

import { Redirect } from 'expo-router';

import { useMyProfile } from '@/hooks/use-my-profile';
import { getProfileGateRedirect } from '@/features/onboarding/profile-gate';
import { useAuthStore } from '@/store/auth-store';
import { Colors } from '@/utils/theme/colors';

export default function IndexScreen() {
  const session = useAuthStore((s) => s.session);
  const isBootstrapping = useAuthStore((s) => s.isBootstrapping);

  const userId = session?.user.id ?? null;
  const myProfileQuery = useMyProfile(userId);

  const isProfileLoading = Boolean(userId) && myProfileQuery.isPending;

  const redirect = getProfileGateRedirect({
    isBootstrapping,
    hasSession: !!session,
    hasProfile: myProfileQuery.data != null,
    isProfileLoading,
  });

  if (redirect) return <Redirect href={redirect} />;

  return (
    <View
      style={{
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: Colors.background,
      }}
    >
      <ActivityIndicator color={Colors.primary} />
    </View>
  );
}

