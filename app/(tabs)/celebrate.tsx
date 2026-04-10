import React from 'react';
import {
    ActivityIndicator,
    Animated,
    FlatList,
    Image,
    Platform,
    RefreshControl,
    StyleSheet,
    Text,
    View,
} from 'react-native';

import { Logo } from '@/components/Logo';

import { useCelebrationWall } from '@/hooks/use-celebration';
import { getAvatarPublicUrl } from '@/services/storage/avatar-upload';
import type { CelebrationItem } from '@/types/interactions';
import { Colors } from '@/utils/theme/colors';

function CelebrationCard(props: { item: CelebrationItem }) {
  const { project, owner } = props.item;
  const avatarUri =
    owner?.avatar_path != null ? getAvatarPublicUrl(owner.avatar_path) : null;
  const completed = project.completed_at
    ? new Date(project.completed_at).toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })
    : '';

  const fadeAnim = React.useRef(new Animated.Value(0)).current;

  React.useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 600,
      useNativeDriver: true,
    }).start();
  }, []);

  return (
    <Animated.View style={[styles.card, { opacity: fadeAnim }]}>
      <View style={styles.row}>
        {avatarUri ? (
          <Image source={{ uri: avatarUri }} style={styles.avatar} accessibilityLabel="Developer avatar" />
        ) : (
          <View style={[styles.avatar, styles.avatarPh]}>
            <Text style={styles.avatarLetter}>{(owner?.username ?? '?').slice(0, 1).toUpperCase()}</Text>
          </View>
        )}
        <View style={{ flex: 1 }}>
          <Text style={styles.name}>{owner?.username ?? 'Developer'}</Text>
          <Text style={styles.date}>{completed}</Text>
        </View>
      </View>
      <Text style={styles.projectTitle}>{project.title}</Text>
    </Animated.View>
  );
}

export default function CelebrateScreen() {
  const { data, isLoading, isError, error, refetch, isRefetching } = useCelebrationWall();

  const headerFadeAnim = React.useRef(new Animated.Value(0)).current;

  React.useEffect(() => {
    Animated.timing(headerFadeAnim, {
      toValue: 1,
      duration: 800,
      useNativeDriver: true,
    }).start();
  }, []);

  return (
    <View style={styles.container}>
      <Animated.View style={[styles.header, { opacity: headerFadeAnim }]}>
        <View style={styles.headerContent}>
          <Logo size={40} />
          <View style={styles.headerText}>
            <Text style={styles.headerTitle}>Celebration wall</Text>
            <Text style={styles.headerSubtitle}>Shipped projects from the community</Text>
          </View>
        </View>
      </Animated.View>

      {isLoading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={Colors.primary} />
        </View>
      ) : isError ? (
        <View style={styles.centered}>
          <Text style={styles.errorText}>{error instanceof Error ? error.message : 'Failed to load'}</Text>
        </View>
      ) : (
        <FlatList
          data={data ?? []}
          keyExtractor={(item) => item.project.id}
          renderItem={({ item }) => <CelebrationCard item={item} />}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl refreshing={isRefetching} onRefresh={() => void refetch()} tintColor={Colors.primary} />
          }
          ListEmptyComponent={
            <Text style={styles.empty}>No completed projects yet. Finish a project to see it here.</Text>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 16,
    backgroundColor: Colors.cardBackground,
    borderBottomWidth: 1,
    borderBottomColor: Colors.surfaceBorder,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  headerText: {
    flex: 1,
  },
  headerTitle: { fontSize: 20, fontWeight: '800', color: Colors.secondary, letterSpacing: -0.5 },
  headerSubtitle: { fontSize: 14, color: Colors.textSecondary, marginTop: 2 },
  list: { paddingTop: 12, paddingBottom: 24 },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  errorText: { color: Colors.error, textAlign: 'center', fontSize: 16 },
  empty: { textAlign: 'center', color: Colors.textTertiary, marginTop: 48, paddingHorizontal: 32, fontSize: 16 },
  card: {
    backgroundColor: Colors.surface,
    marginHorizontal: 16,
    marginBottom: 12,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    ...(Platform.OS === 'web' ? { boxShadow: '0 2px 8px rgba(0,0,0,0.3)' } : {}),
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 10 },
  avatar: { width: 48, height: 48, borderRadius: 24 },
  avatarPh: { backgroundColor: Colors.inputBackground, alignItems: 'center', justifyContent: 'center' },
  avatarLetter: { fontSize: 20, fontWeight: '800', color: Colors.secondary },
  name: { fontSize: 16, fontWeight: '800', color: Colors.text },
  date: { fontSize: 13, color: Colors.primary, fontWeight: '600', marginTop: 2 },
  projectTitle: { fontSize: 17, fontWeight: '700', color: Colors.text },
});
