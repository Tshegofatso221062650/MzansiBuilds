import React from 'react';
import { Animated, Image, Platform, StyleSheet, Text, View } from 'react-native';

import { getAvatarPublicUrl } from '@/services/storage/avatar-upload';
import type { FeedItem } from '@/types/project';
import { Colors } from '@/utils/theme/colors';

interface ProjectFeedCardProps {
  item: FeedItem;
}

function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  } catch {
    return iso;
  }
}

export function ProjectFeedCard(props: ProjectFeedCardProps) {
  const { project, owner, latestMilestone } = props.item;

  const avatarUri =
    owner?.avatar_path != null ? getAvatarPublicUrl(owner.avatar_path) : null;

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
      <View style={styles.header}>
        {avatarUri ? (
          <Image source={{ uri: avatarUri }} style={styles.avatar} accessibilityLabel="Developer avatar" />
        ) : (
          <View style={[styles.avatar, styles.avatarPlaceholder]}>
            <Text style={styles.avatarInitial}>
              {(owner?.username ?? '?').slice(0, 1).toUpperCase()}
            </Text>
          </View>
        )}
        <View style={styles.headerText}>
          <Text style={styles.username}>{owner?.username ?? 'Unknown'}</Text>
          <Text style={styles.stage}>{project.stage}</Text>
        </View>
      </View>

      <Text style={styles.title}>{project.title}</Text>
      <Text style={styles.description} numberOfLines={4}>
        {project.description}
      </Text>

      {project.tech_stack.length > 0 ? (
        <View style={styles.tags}>
          {project.tech_stack.slice(0, 6).map((tag) => (
            <View key={tag} style={styles.tag}>
              <Text style={styles.tagText}>{tag}</Text>
            </View>
          ))}
        </View>
      ) : null}

      {latestMilestone ? (
        <View style={styles.updateBox}>
          <Text style={styles.updateLabel}>Latest update</Text>
          <Text style={styles.updateTitle}>{latestMilestone.title}</Text>
          <Text style={styles.updateMeta}>{formatDate(latestMilestone.occurred_at)}</Text>
          <Text style={styles.updateBody} numberOfLines={3}>
            {latestMilestone.description}
          </Text>
        </View>
      ) : (
        <Text style={styles.noUpdate}>No milestones yet</Text>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 16,
    marginHorizontal: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    ...(Platform.OS === 'web' ? { boxShadow: '0 2px 8px rgba(0,0,0,0.3)' } : {}),
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 12,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
  },
  avatarPlaceholder: {
    backgroundColor: Colors.inputBackground,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitial: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.secondary,
  },
  headerText: {
    flex: 1,
  },
  username: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.text,
  },
  stage: {
    fontSize: 13,
    color: Colors.primary,
    fontWeight: '600',
    marginTop: 2,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.text,
    marginBottom: 6,
  },
  description: {
    fontSize: 14,
    lineHeight: 20,
    color: Colors.textSecondary,
    marginBottom: 10,
  },
  tags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 12,
  },
  tag: {
    backgroundColor: Colors.inputBackground,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
  },
  tagText: {
    fontSize: 12,
    color: Colors.primary,
    fontWeight: '600',
  },
  updateBox: {
    backgroundColor: Colors.cardBackground,
    borderRadius: 12,
    padding: 12,
    borderLeftWidth: 3,
    borderLeftColor: Colors.primary,
  },
  updateLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textTertiary,
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  updateTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.text,
  },
  updateMeta: {
    fontSize: 12,
    color: Colors.textTertiary,
    marginTop: 2,
    marginBottom: 6,
  },
  updateBody: {
    fontSize: 13,
    lineHeight: 18,
    color: Colors.textSecondary,
  },
  noUpdate: {
    fontSize: 13,
    color: Colors.textTertiary,
    fontStyle: 'italic',
  },
});
