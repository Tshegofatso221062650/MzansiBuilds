import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import {
    Alert,
    Animated,
    Image,
    Platform,
    Pressable,
    ScrollView,
    Text,
    TextInput,
    View,
} from 'react-native';

import { Logo } from '@/components/Logo';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';

import { upsertMyProfile } from '@/services/profile/profile-repo';
import { uploadAvatarFromUri } from '@/services/storage/avatar-upload';
import { useAuthStore } from '@/store/auth-store';
import { Colors } from '@/utils/theme/colors';

const usernameSchema = z.string().min(3).max(24).regex(/^[a-zA-Z0-9_]+$/);
const bioSchema = z.string().max(280);

function parseTechStack(input: string): string[] {
  return input
    .split(',')
    .map((t) => t.trim())
    .filter((t) => t.length > 0);
}

function resolveMimeType(asset: ImagePicker.ImagePickerAsset): string {
  if (asset.mimeType) return asset.mimeType;
  const uri = asset.uri.toLowerCase();
  if (uri.endsWith('.png')) return 'image/png';
  if (uri.endsWith('.webp')) return 'image/webp';
  return 'image/jpeg';
}

export default function ProfileOnboardingScreen() {
  const router = useRouter();
  const session = useAuthStore((s) => s.session);
  const userId = session?.user.id;

  const fadeAnim = React.useRef(new Animated.Value(0)).current;
  const slideAnim = React.useRef(new Animated.Value(30)).current;

  React.useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 800,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  const [username, setUsername] = useState('');
  const [bio, setBio] = useState('');
  const [techStackCsv, setTechStackCsv] = useState('');
  const [pickedUri, setPickedUri] = useState<string | null>(null);
  const [pickedMimeType, setPickedMimeType] = useState<string | null>(null);

  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: async () => {
      if (!userId) throw new Error('Not authenticated');

      let avatarPath: string | null = null;
      if (pickedUri && pickedMimeType) {
        avatarPath = await uploadAvatarFromUri(userId, pickedUri, pickedMimeType);
      }

      return upsertMyProfile(userId, {
        username: usernameSchema.parse(username),
        bio: bioSchema.parse(bio),
        techStack: parseTechStack(techStackCsv),
        avatarPath,
      });
    },
    onSuccess: async (profile) => {
      await queryClient.setQueryData(['my-profile', userId], profile);
      router.replace('/');
    },
  });

  const isValid = useMemo(() => {
    const usernameOk = usernameSchema.safeParse(username).success;
    const bioOk = bioSchema.safeParse(bio).success;
    return usernameOk && bioOk;
  }, [username, bio]);

  async function onPickAvatar() {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Permission needed', 'Allow photo library access to set your avatar.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.85,
    });

    if (result.canceled || result.assets.length === 0) return;

    const asset = result.assets[0];
    setPickedUri(asset.uri);
    setPickedMimeType(resolveMimeType(asset));
  }

  async function onSave() {
    try {
      await mutation.mutateAsync();
    } catch (e) {
      Alert.alert('Profile save failed', e instanceof Error ? e.message : 'Unknown error');
    }
  }

  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{
        flexGrow: 1,
        padding: 24,
        backgroundColor: Colors.background,
        justifyContent: 'center',
        gap: 20,
      }}
    >
      <Animated.View
        style={{
          opacity: fadeAnim,
          transform: [{ translateY: slideAnim }],
          alignItems: 'center',
          marginBottom: 20,
        }}
      >
        <Logo size={120} />
        <Text style={{ fontSize: 32, fontWeight: '800', color: Colors.secondary, marginTop: 16, letterSpacing: -0.5 }}>Create your profile</Text>
        <Text style={{ color: Colors.textSecondary, fontSize: 16, marginTop: 8, textAlign: 'center' }}>This helps other developers find and collaborate with you.</Text>
      </Animated.View>

      <Animated.View
        style={{
          opacity: fadeAnim,
          transform: [{ translateY: slideAnim }],
          backgroundColor: Colors.surface,
          borderRadius: 24,
          padding: 24,
          borderWidth: 1,
          borderColor: Colors.surfaceBorder,
          backdropFilter: 'blur(20px)',
          gap: 20,
        }}
      >

        <View style={{ alignItems: 'center', gap: 12 }}>
          {pickedUri ? (
            <Image
              source={{ uri: pickedUri }}
              style={{ width: 120, height: 120, borderRadius: 60, backgroundColor: Colors.inputBackground }}
              accessibilityLabel="Avatar preview"
            />
          ) : (
            <View
              style={{
                width: 120,
                height: 120,
                borderRadius: 60,
                backgroundColor: Colors.inputBackground,
                alignItems: 'center',
                justifyContent: 'center',
                borderWidth: 2,
                borderColor: Colors.surfaceBorder,
              }}
            >
              <Text style={{ color: Colors.textTertiary, fontSize: 12 }}>No photo</Text>
            </View>
          )}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Choose profile photo"
            onPress={onPickAvatar}
            style={({ pressed }) => ({
              paddingVertical: 10,
              paddingHorizontal: 16,
              borderRadius: 12,
              borderWidth: 1,
              borderColor: Colors.primary,
              opacity: pressed ? 0.85 : 1,
            })}
          >
            <Text style={{ color: Colors.primary, fontWeight: '600' }}>Choose avatar</Text>
          </Pressable>
        </View>

        <TextInput
          value={username}
          onChangeText={setUsername}
          autoCapitalize="none"
          placeholder="Username (letters/numbers/_)"
          placeholderTextColor={Colors.textTertiary}
          accessibilityLabel="Username"
          style={{
            backgroundColor: Colors.inputBackground,
            borderWidth: 1,
            borderColor: Colors.inputBorder,
            borderRadius: 16,
            padding: 16,
            color: Colors.text,
            fontSize: 16,
          }}
        />

        <TextInput
          value={bio}
          onChangeText={setBio}
          placeholder="Bio (optional, max 280)"
          placeholderTextColor={Colors.textTertiary}
          accessibilityLabel="Bio"
          multiline
          style={{
            backgroundColor: Colors.inputBackground,
            borderWidth: 1,
            borderColor: Colors.inputBorder,
            borderRadius: 16,
            padding: 16,
            minHeight: 80,
            color: Colors.text,
            fontSize: 16,
          }}
        />

        <TextInput
          value={techStackCsv}
          onChangeText={setTechStackCsv}
          placeholder="Tech stack tags (comma separated)"
          placeholderTextColor={Colors.textTertiary}
          accessibilityLabel="Tech stack"
          style={{
            backgroundColor: Colors.inputBackground,
            borderWidth: 1,
            borderColor: Colors.inputBorder,
            borderRadius: 16,
            padding: 16,
            color: Colors.text,
            fontSize: 16,
          }}
        />

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Save profile"
          disabled={!isValid || mutation.isPending}
          onPress={onSave}
          style={({ pressed }) => ({
            backgroundColor: !isValid || mutation.isPending ? 'rgba(183, 229, 211, 0.3)' : Colors.primary,
            padding: 16,
            borderRadius: 16,
            opacity: pressed ? 0.8 : 1,
            ...(Platform.OS === 'web' ? { boxShadow: `0 4px 8px ${Colors.primary}4d` } : {
              shadowColor: Colors.primary,
              shadowOffset: { width: 0, height: 4 },
              shadowOpacity: 0.3,
              shadowRadius: 8,
              elevation: 4,
            }),
          })}
        >
          <Text style={{ color: Colors.text, textAlign: 'center', fontWeight: '700', fontSize: 16 }}>
            {mutation.isPending ? 'Saving…' : 'Save & Continue'}
          </Text>
        </Pressable>
      </Animated.View>
    </ScrollView>
  );
}
