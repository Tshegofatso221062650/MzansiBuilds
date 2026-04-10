import { useRouter, type Href } from 'expo-router';
import React, { useState } from 'react';
import {
    ActivityIndicator,
    FlatList,
    Pressable,
    RefreshControl,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    View
} from 'react-native';

import { Logo } from '@/components/Logo';
import { ProjectFeedCard } from '@/components/feed/project-feed-card';
import { useProjectFeed } from '@/hooks/use-project-feed';
import type { ProjectStage } from '@/types/project';
import { Colors } from '@/utils/theme/colors';
import { commonStyles } from '@/utils/theme/common-styles';

const STAGES: ProjectStage[] = ['Idea', 'MVP', 'Scaling', 'Completed'];
const ALL_STAGES = 'All';

export default function FeedScreen() {
  const router = useRouter();
  const [selectedStage, setSelectedStage] = useState<ProjectStage | typeof ALL_STAGES>(ALL_STAGES);
  const [techStackFilter, setTechStackFilter] = useState('');

  const filters = selectedStage !== ALL_STAGES ? { stage: selectedStage, techStack: techStackFilter || undefined } : { techStack: techStackFilter || undefined };
  const { data, isLoading, isError, error, refetch, isRefetching } = useProjectFeed(filters);

  return (
    <View style={styles.container}>
      <View style={commonStyles.header}>
        <View style={commonStyles.headerContent}>
          <Logo size={40} />
          <View style={commonStyles.headerText}>
            <Text style={commonStyles.headerTitle}>Live feed</Text>
            <Text style={commonStyles.headerSubtitle}>Projects building in public</Text>
          </View>
        </View>
      </View>

      <View style={styles.filterContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterScroll}>
          <Pressable
            onPress={() => setSelectedStage(ALL_STAGES)}
            style={({ pressed }) => [
              commonStyles.filterChip,
              selectedStage === ALL_STAGES ? commonStyles.filterChipActive : commonStyles.filterChipInactive,
              pressed && styles.filterChipPressed,
            ]}
          >
            <Text style={selectedStage === ALL_STAGES ? commonStyles.filterChipTextActive : commonStyles.filterChipTextInactive}>All</Text>
          </Pressable>
          {STAGES.map((stage) => (
            <Pressable
              key={stage}
              onPress={() => setSelectedStage(stage)}
              style={({ pressed }) => [
                commonStyles.filterChip,
                selectedStage === stage ? commonStyles.filterChipActive : commonStyles.filterChipInactive,
                pressed && styles.filterChipPressed,
              ]}
            >
              <Text style={selectedStage === stage ? commonStyles.filterChipTextActive : commonStyles.filterChipTextInactive}>{stage}</Text>
            </Pressable>
          ))}
        </ScrollView>
        <TextInput
          value={techStackFilter}
          onChangeText={setTechStackFilter}
          placeholder="Filter by tech stack"
          placeholderTextColor={Colors.textTertiary}
          style={styles.techStackInput}
        />
      </View>

      {isLoading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={Colors.primary} />
        </View>
      ) : isError ? (
        <View style={styles.centered}>
          <Text style={styles.errorText}>{error instanceof Error ? error.message : 'Failed to load feed'}</Text>
        </View>
      ) : (
        <FlatList
          data={data ?? []}
          keyExtractor={(item) => item.project.id}
          renderItem={({ item }) => (
            <Pressable
              onPress={() =>
                router.push(`/project/${item.project.id}` as Href)
              }
              accessibilityRole="button"
              accessibilityLabel={`Open project ${item.project.title}`}
            >
              <ProjectFeedCard item={item} />
            </Pressable>
          )}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl refreshing={isRefetching} onRefresh={() => void refetch()} tintColor={Colors.primary} />
          }
          ListEmptyComponent={
            <Text style={styles.empty}>No projects found matching your filters.</Text>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0a0a0a',
  },
  filterContainer: {
    backgroundColor: Colors.surface,
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.surfaceBorder,
  },
  filterScroll: {
    marginBottom: 8,
  },
  filterChipPressed: {
    opacity: 0.7,
  },
  techStackInput: {
    backgroundColor: Colors.inputBackground,
    borderWidth: 1,
    borderColor: Colors.inputBorder,
    borderRadius: 12,
    padding: 12,
    color: Colors.text,
    fontSize: 14,
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorText: {
    color: Colors.error,
    textAlign: 'center',
    paddingHorizontal: 20,
  },
  listContent: {
    paddingBottom: 20,
  },
  empty: {
    textAlign: 'center',
    color: Colors.textSecondary,
    marginTop: 40,
    paddingHorizontal: 20,
  },
});
