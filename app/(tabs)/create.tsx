import { useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import {
    Alert,
    Animated,
    Platform,
    Pressable,
    ScrollView,
    Text,
    TextInput,
    View,
} from 'react-native';

import { Logo } from '@/components/Logo';
import { useCreateProject } from '@/hooks/use-create-project';
import { useAuthStore } from '@/store/auth-store';
import type { ProjectStage } from '@/types/project';
import { Colors } from '@/utils/theme/colors';
import { commonStyles } from '@/utils/theme/common-styles';

const STAGES: ProjectStage[] = ['Idea', 'MVP', 'Scaling', 'Completed'];

function parseTechStack(input: string): string[] {
  return input
    .split(',')
    .map((t) => t.trim())
    .filter((t) => t.length > 0);
}

export default function CreateProjectScreen() {
  const router = useRouter();
  const session = useAuthStore((s) => s.session);
  const userId = session?.user.id ?? null;

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [techStackCsv, setTechStackCsv] = useState('');
  const [stage, setStage] = useState<ProjectStage>('Idea');
  const [supportNeeded, setSupportNeeded] = useState('');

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

  const mutation = useCreateProject(userId);

  const techStack = useMemo(() => parseTechStack(techStackCsv), [techStackCsv]);

  const canSubmit = useMemo(() => {
    return title.trim().length >= 2 && description.trim().length >= 10 && techStack.length >= 1;
  }, [title, description, techStack.length]);

  async function onSubmit() {
    try {
      await mutation.mutateAsync({
        title: title.trim(),
        description: description.trim(),
        techStack,
        stage,
        supportNeeded: supportNeeded.trim() || undefined,
      });
      router.replace('/(tabs)');
    } catch (e) {
      Alert.alert('Could not create project', e instanceof Error ? e.message : 'Unknown error');
    }
  }

  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{
        padding: 24,
        paddingBottom: 40,
        backgroundColor: Colors.background,
      }}
    >
      <Animated.View
        style={{
          opacity: fadeAnim,
          transform: [{ translateY: slideAnim }],
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 8 }}>
          <Logo size={40} />
          <Text style={{ fontSize: 20, fontWeight: '800', color: Colors.secondary, letterSpacing: -0.5 }}>
            New project
          </Text>
        </View>
        <Text style={{ color: Colors.textSecondary, marginBottom: 24, fontSize: 16 }}>
          Share what you are building and what stage you are in.
        </Text>

        <View style={{ backgroundColor: Colors.surface, borderRadius: 24, padding: 24, borderWidth: 1, borderColor: Colors.surfaceBorder, backdropFilter: 'blur(20px)', gap: 20 }}>
          <View>
            <Text style={commonStyles.label}>Title</Text>
            <TextInput
              value={title}
              onChangeText={setTitle}
              placeholder="Project title"
              placeholderTextColor={Colors.textTertiary}
              accessibilityLabel="Project title"
              style={commonStyles.input}
            />
          </View>

          <View>
            <Text style={commonStyles.label}>Description</Text>
            <TextInput
              value={description}
              onChangeText={setDescription}
              placeholder="What are you building? (min 10 characters)"
              placeholderTextColor={Colors.textTertiary}
              accessibilityLabel="Project description"
              multiline
              style={[commonStyles.input, commonStyles.inputMultiline]}
            />
          </View>

          <View>
            <Text style={commonStyles.label}>Tech stack</Text>
            <TextInput
              value={techStackCsv}
              onChangeText={setTechStackCsv}
              placeholder="e.g. TypeScript, Expo, Supabase"
              placeholderTextColor={Colors.textTertiary}
              accessibilityLabel="Tech stack"
              style={commonStyles.input}
            />
          </View>

          <View>
            <Text style={commonStyles.label}>Stage</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>
              {STAGES.map((s) => (
                <Pressable
                  key={s}
                  onPress={() => setStage(s)}
                  accessibilityRole="button"
                  accessibilityLabel={`Stage ${s}`}
                  accessibilityState={{ selected: stage === s }}
                  style={({ pressed }) => ({
                    paddingVertical: 10,
                    paddingHorizontal: 14,
                    borderRadius: 999,
                    borderWidth: 2,
                    borderColor: stage === s ? Colors.primary : Colors.surfaceBorder,
                    backgroundColor: stage === s ? Colors.inputBackground : 'transparent',
                    opacity: pressed ? 0.85 : 1,
                  })}
                >
                  <Text style={{ fontWeight: '700', color: stage === s ? Colors.primary : Colors.textSecondary }}>{s}</Text>
                </Pressable>
              ))}
            </View>
          </View>

          <View>
            <Text style={commonStyles.label}>Support needed (optional)</Text>
            <TextInput
              value={supportNeeded}
              onChangeText={setSupportNeeded}
              placeholder="Collaborators, feedback, infra…"
              placeholderTextColor={Colors.textTertiary}
              accessibilityLabel="Support needed"
              multiline
              style={[commonStyles.input, { minHeight: 72 }]}
            />
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Create project"
            disabled={!canSubmit || mutation.isPending}
            onPress={onSubmit}
            style={({ pressed }) => ({
              backgroundColor: !canSubmit || mutation.isPending ? 'rgba(183, 229, 211, 0.3)' : Colors.primary,
              padding: 16,
              borderRadius: 16,
              marginTop: 8,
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
              {mutation.isPending ? 'Creating…' : 'Create project'}
            </Text>
          </Pressable>
        </View>
      </Animated.View>
    </ScrollView>
  );
}
