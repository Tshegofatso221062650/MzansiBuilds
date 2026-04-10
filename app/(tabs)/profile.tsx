import * as ImagePicker from 'expo-image-picker';
import { useRouter, type Href } from 'expo-router';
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

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';

import { Logo } from '@/components/Logo';
import { useMyProfile } from '@/hooks/use-my-profile';
import { useSearchUsers } from '@/hooks/use-search-users';
import { upsertMyProfile } from '@/services/profile/profile-repo';
import { getAvatarPublicUrl, uploadAvatarFromUri } from '@/services/storage/avatar-upload';
import { useAuthStore } from '@/store/auth-store';
import type { UserProfile } from '@/types/profile';
import { Colors } from '@/utils/theme/colors';
import { commonStyles } from '@/utils/theme/common-styles';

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

export default function ProfileScreen() {
  const router = useRouter();
  const session = useAuthStore((s) => s.session);
  const userId = session?.user.id;
  const signOut = useAuthStore((s) => s.signOut);

  const { data: profile, isLoading } = useMyProfile(userId ?? null);
  const queryClient = useQueryClient();

  const [isEditing, setIsEditing] = useState(false);
  const [username, setUsername] = useState('');
  const [bio, setBio] = useState('');
  const [techStackCsv, setTechStackCsv] = useState('');
  const [pickedUri, setPickedUri] = useState<string | null>(null);
  const [pickedMimeType, setPickedMimeType] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const { data: searchResults, isLoading: isSearching } = useSearchUsers(searchQuery);

  const fadeAnim = React.useRef(new Animated.Value(0)).current;

  React.useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 600,
      useNativeDriver: true,
    }).start();
  }, []);

  React.useEffect(() => {
    if (profile && !isEditing) {
      setUsername(profile.username);
      setBio(profile.bio);
      setTechStackCsv(profile.tech_stack.join(', '));
    }
  }, [profile, isEditing]);

  const isValid = useMemo(() => {
    const usernameOk = usernameSchema.safeParse(username).success;
    const bioOk = bioSchema.safeParse(bio).success;
    return usernameOk && bioOk;
  }, [username, bio]);

  const mutation = useMutation({
    mutationFn: async () => {
      if (!userId) throw new Error('Not authenticated');

      let avatarPath: string | null = profile?.avatar_path ?? null;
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
    onSuccess: async (updatedProfile) => {
      await queryClient.setQueryData(['my-profile', userId], updatedProfile);
      setIsEditing(false);
      setPickedUri(null);
      setPickedMimeType(null);
      Alert.alert('Success', 'Profile updated successfully');
    },
  });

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
      Alert.alert('Profile update failed', e instanceof Error ? e.message : 'Unknown error');
    }
  }

  async function onLogout() {
    async function performLogout() {
      try {
        await signOut();
        router.replace('/(auth)/login');
      } catch (e) {
        Alert.alert('Logout failed', e instanceof Error ? e.message : 'Unknown error');
      }
    }

    if (Platform.OS === 'web') {
      const ok = globalThis.confirm?.('Are you sure you want to log out?') ?? true;
      if (!ok) return;
      await performLogout();
      return;
    }

    Alert.alert('Log out', 'Are you sure you want to log out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Log out', style: 'destructive', onPress: () => void performLogout() },
    ]);
  }

  if (isLoading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: Colors.background }}>
        <Text style={{ color: Colors.textSecondary }}>Loading...</Text>
      </View>
    );
  }

  const avatarUri = pickedUri || (profile?.avatar_path ? getAvatarPublicUrl(profile.avatar_path) : null);

  return (
    <ScrollView
      contentContainerStyle={{
        padding: 24,
        backgroundColor: Colors.background,
        paddingBottom: 40,
      }}
    >
      <Animated.View style={{ opacity: fadeAnim }}>
        <View style={{ alignItems: 'center', marginBottom: 32 }}>
          <Logo size={80} />
        </View>

        <View style={{ backgroundColor: Colors.surface, borderRadius: 24, padding: 24, borderWidth: 1, borderColor: Colors.surfaceBorder, backdropFilter: 'blur(20px)', gap: 24 }}>
          <View style={{ alignItems: 'center', gap: 16 }}>
            {avatarUri ? (
              <Image
                source={{ uri: avatarUri }}
                style={{ width: 120, height: 120, borderRadius: 60, backgroundColor: Colors.inputBackground }}
                accessibilityLabel="Avatar"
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
            
            {isEditing ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Change avatar"
                onPress={onPickAvatar}
                style={({ pressed }) => ({
                  paddingVertical: 8,
                  paddingHorizontal: 16,
                  borderRadius: 12,
                  borderWidth: 1,
                  borderColor: Colors.primary,
                  opacity: pressed ? 0.85 : 1,
                })}
              >
                <Text style={{ color: Colors.primary, fontWeight: '600' }}>Change avatar</Text>
              </Pressable>
            ) : null}
          </View>

          {isEditing ? (
            <>
              <View>
                <Text style={commonStyles.label}>Username</Text>
                <TextInput
                  value={username}
                  onChangeText={setUsername}
                  autoCapitalize="none"
                  placeholder="Username"
                  placeholderTextColor={Colors.textTertiary}
                  style={commonStyles.input}
                />
              </View>

              <View>
                <Text style={commonStyles.label}>Bio</Text>
                <TextInput
                  value={bio}
                  onChangeText={setBio}
                  placeholder="Bio"
                  placeholderTextColor={Colors.textTertiary}
                  multiline
                  style={[commonStyles.input, { minHeight: 80 }]}
                />
              </View>

              <View>
                <Text style={commonStyles.label}>Tech stack</Text>
                <TextInput
                  value={techStackCsv}
                  onChangeText={setTechStackCsv}
                  placeholder="Tech stack (comma separated)"
                  placeholderTextColor={Colors.textTertiary}
                  style={commonStyles.input}
                />
              </View>

              <View style={{ flexDirection: 'row', gap: 12 }}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Cancel"
                  onPress={() => {
                    setIsEditing(false);
                    setPickedUri(null);
                    setPickedMimeType(null);
                    if (profile) {
                      setUsername(profile.username);
                      setBio(profile.bio);
                      setTechStackCsv(profile.tech_stack.join(', '));
                    }
                  }}
                  style={({ pressed }) => ({
                    flex: 1,
                    ...commonStyles.buttonSecondary,
                    opacity: pressed ? 0.8 : 1,
                  })}
                >
                  <Text style={commonStyles.buttonSecondaryText}>
                    Cancel
                  </Text>
                </Pressable>

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Save"
                  disabled={!isValid || mutation.isPending}
                  onPress={onSave}
                  style={({ pressed }) => ({
                    flex: 1,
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
                  <Text style={commonStyles.buttonPrimaryText}>
                    {mutation.isPending ? 'Saving…' : 'Save'}
                  </Text>
                </Pressable>
              </View>
            </>
          ) : (
            <>
              <Text style={{ fontSize: 24, fontWeight: '800', color: Colors.secondary, textAlign: 'center' }}>
                {profile?.username}
              </Text>
              {profile?.bio ? (
                <Text style={{ fontSize: 16, color: Colors.textSecondary, textAlign: 'center', lineHeight: 22 }}>
                  {profile.bio}
                </Text>
              ) : null}
              {profile?.tech_stack && profile.tech_stack.length > 0 ? (
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, justifyContent: 'center' }}>
                  {profile.tech_stack.map((tag) => (
                    <View key={tag} style={{
                      backgroundColor: Colors.inputBackground,
                      paddingHorizontal: 10,
                      paddingVertical: 4,
                      borderRadius: 999,
                      borderWidth: 1,
                      borderColor: Colors.surfaceBorder,
                    }}>
                      <Text style={{ fontSize: 12, color: Colors.primary, fontWeight: '600' }}>{tag}</Text>
                    </View>
                  ))}
                </View>
              ) : null}

              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Edit profile"
                onPress={() => setIsEditing(true)}
                style={({ pressed }) => ({
                  backgroundColor: Colors.inputBackground,
                  padding: 16,
                  borderRadius: 16,
                  opacity: pressed ? 0.8 : 1,
                  borderWidth: 1,
                  borderColor: Colors.surfaceBorder,
                })}
              >
                <Text style={{ color: Colors.text, textAlign: 'center', fontWeight: '700', fontSize: 16 }}>
                  Edit profile
                </Text>
              </Pressable>
            </>
          )}
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Log out"
          onPress={onLogout}
          style={({ pressed }) => ({
            backgroundColor: 'rgba(255, 71, 87, 0.1)',
            padding: 16,
            borderRadius: 16,
            marginTop: 24,
            opacity: pressed ? 0.8 : 1,
            borderWidth: 1,
            borderColor: Colors.error,
          })}
        >
          <Text style={{ color: Colors.error, textAlign: 'center', fontWeight: '700', fontSize: 16 }}>
            Log out
          </Text>
        </Pressable>

        <View style={{ marginTop: 32, backgroundColor: Colors.surface, borderRadius: 24, padding: 24, borderWidth: 1, borderColor: Colors.surfaceBorder }}>
          <Text style={{ fontSize: 18, fontWeight: '800', color: Colors.secondary, marginBottom: 16 }}>Search Users</Text>
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search by username (min 2 chars)"
            placeholderTextColor={Colors.textTertiary}
            style={{
              backgroundColor: Colors.inputBackground,
              borderWidth: 1,
              borderColor: Colors.inputBorder,
              borderRadius: 16,
              padding: 16,
              color: Colors.text,
              fontSize: 16,
              marginBottom: 16,
            }}
          />
          {isSearching ? (
            <Text style={{ color: Colors.textSecondary, textAlign: 'center' }}>Searching...</Text>
          ) : searchResults && searchResults.length > 0 ? (
            searchResults.map((user: UserProfile) => (
              <Pressable
                key={user.id}
                onPress={() => router.push(`/user/${user.id}` as Href)}
                style={({ pressed }) => ({
                  flexDirection: 'row',
                  alignItems: 'center',
                  paddingVertical: 12,
                  borderBottomWidth: 1,
                  borderBottomColor: Colors.surfaceBorder,
                  opacity: pressed ? 0.7 : 1,
                })}
              >
                {user.avatar_path ? (
                  <Image source={{ uri: getAvatarPublicUrl(user.avatar_path) }} style={{ width: 40, height: 40, borderRadius: 20, marginRight: 12 }} />
                ) : (
                  <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: Colors.inputBackground, marginRight: 12, alignItems: 'center', justifyContent: 'center' }}>
                    <Text style={{ color: Colors.primary, fontWeight: '700' }}>{user.username.slice(0, 1).toUpperCase()}</Text>
                  </View>
                )}
                <View>
                  <Text style={{ color: Colors.text, fontWeight: '700' }}>{user.username}</Text>
                  {user.bio ? <Text style={{ color: Colors.textSecondary, fontSize: 13 }}>{user.bio}</Text> : null}
                </View>
              </Pressable>
            ))
          ) : searchQuery.length >= 2 && searchResults && searchResults.length === 0 ? (
            <Text style={{ color: Colors.textSecondary, textAlign: 'center' }}>No users found</Text>
          ) : null}
        </View>
      </Animated.View>
    </ScrollView>
  );
}
