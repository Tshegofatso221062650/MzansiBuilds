import { useLocalSearchParams } from 'expo-router';
import React from 'react';
import {
    ActivityIndicator,
    Image as RNImage,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from 'react-native';

import { Logo } from '@/components/Logo';
import { useUserProfile } from '@/hooks/use-user-profile';
import { useUserProjects } from '@/hooks/use-user-projects';
import { getAvatarPublicUrl } from '@/services/storage/avatar-upload';
import type { ProjectStage } from '@/types/project';
import { Colors } from '@/utils/theme/colors';
import { commonStyles } from '@/utils/theme/common-styles';

const Image = RNImage;

function getStageColor(stage: ProjectStage): string {
  switch (stage) {
    case 'Idea':
      return 'rgba(183, 229, 211, 0.2)';
    case 'MVP':
      return 'rgba(147, 197, 253, 0.2)';
    case 'Scaling':
      return 'rgba(251, 191, 36, 0.2)';
    case 'Completed':
      return 'rgba(34, 197, 94, 0.2)';
    default:
      return Colors.inputBackground;
  }
}

export default function UserProfileScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const userId = typeof id === 'string' ? id : id?.[0];

  const { data: user, isLoading, isError } = useUserProfile(userId);
  const { data: projects, isLoading: isLoadingProjects } = useUserProjects(userId);

  if (!userId) {
    return (
      <View style={styles.centered}>
        <Text style={commonStyles.textError}>Invalid user ID</Text>
      </View>
    );
  }

  if (isLoading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator color={Colors.primary} size="large" />
      </View>
    );
  }

  if (isError) {
    return (
      <View style={styles.centered}>
        <Text style={commonStyles.textError}>Error loading user profile</Text>
      </View>
    );
  }

  if (!user) {
    return (
      <View style={styles.centered}>
        <Text style={commonStyles.textSecondary}>User not found</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer}>
      <View style={styles.header}>
        <Logo size={40} />
        <Text style={styles.headerTitle}>User Profile</Text>
      </View>
      
      <View style={commonStyles.card}>
        <View style={styles.avatarContainer}>
          {user.avatar_path ? (
            <Image source={{ uri: getAvatarPublicUrl(user.avatar_path) }} style={styles.avatar} />
          ) : (
            <View style={styles.avatarPlaceholder}>
              <Text style={styles.avatarText}>{user.username.slice(0, 1).toUpperCase()}</Text>
            </View>
          )}
        </View>
        <Text style={styles.username}>{user.username}</Text>
        {user.bio ? <Text style={styles.bio}>{user.bio}</Text> : null}
        {user.tech_stack.length > 0 ? (
          <View style={styles.techStackContainer}>
            <Text style={styles.techStackLabel}>Tech Stack:</Text>
            <Text style={styles.techStackText}>{user.tech_stack.join(', ')}</Text>
          </View>
        ) : null}
      </View>

      <View style={commonStyles.card}>
        <Text style={commonStyles.sectionTitle}>Projects</Text>
        {isLoadingProjects ? (
          <ActivityIndicator color={Colors.primary} size="small" />
        ) : projects && projects.length > 0 ? (
          projects.map((project) => (
            <View key={project.id} style={styles.projectItem}>
              <Text style={styles.projectTitle}>{project.title}</Text>
              <Text style={styles.projectDescription} numberOfLines={2}>{project.description}</Text>
              <View style={styles.projectMeta}>
                <View style={[styles.stageBadge, { backgroundColor: getStageColor(project.stage) }]}>
                  <Text style={styles.stageText}>{project.stage}</Text>
                </View>
                {project.tech_stack.length > 0 && (
                  <Text style={styles.projectTechStack}>
                    {project.tech_stack.slice(0, 3).join(', ')}
                    {project.tech_stack.length > 3 ? '...' : ''}
                  </Text>
                )}
              </View>
            </View>
          ))
        ) : (
          <Text style={commonStyles.textSecondary}>No projects yet</Text>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  contentContainer: {
    padding: 20,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 24,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: Colors.secondary,
  },
  avatarContainer: {
    alignItems: 'center',
    marginBottom: 16,
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
  },
  avatarPlaceholder: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: Colors.inputBackground,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: Colors.surfaceBorder,
  },
  avatarText: {
    color: Colors.primary,
    fontWeight: '700',
    fontSize: 24,
  },
  username: {
    fontSize: 24,
    fontWeight: '800',
    color: Colors.secondary,
    textAlign: 'center',
    marginBottom: 8,
  },
  bio: {
    fontSize: 14,
    color: Colors.textSecondary,
    textAlign: 'center',
  },
  techStackContainer: {
    marginTop: 12,
  },
  techStackLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textSecondary,
    marginBottom: 4,
  },
  techStackText: {
    fontSize: 14,
    color: Colors.text,
  },
  projectItem: {
    padding: 12,
    marginBottom: 8,
    backgroundColor: Colors.inputBackground,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
  },
  projectTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.text,
    marginBottom: 4,
  },
  projectDescription: {
    fontSize: 14,
    color: Colors.textSecondary,
    marginBottom: 8,
  },
  projectMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  stageBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  stageText: {
    fontSize: 12,
    fontWeight: '700',
  },
  projectTechStack: {
    fontSize: 12,
    color: Colors.textSecondary,
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
