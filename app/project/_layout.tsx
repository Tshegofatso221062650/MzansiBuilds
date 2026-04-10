import { Stack } from 'expo-router';
import React from 'react';

import { Logo } from '@/components/Logo';

export default function ProjectStackLayout() {
  return (
    <Stack
      screenOptions={{
        headerStyle: {
          backgroundColor: '#0a0a0a',
        },
        headerTintColor: '#fff',
        headerTitle: () => <Logo size={32} />,
      }}
    >
      <Stack.Screen name="[id]" options={{ headerBackTitle: 'Back' }} />
    </Stack>
  );
}
