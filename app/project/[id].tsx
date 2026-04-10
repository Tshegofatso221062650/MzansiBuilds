import { useLocalSearchParams, useNavigation } from 'expo-router';
import React, { useLayoutEffect, useMemo, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    Animated,
    KeyboardAvoidingView,
    Platform,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    View,
} from 'react-native';

import { Logo } from '@/components/Logo';

import { useCollaboration } from '@/hooks/use-collaboration';
import { useComments } from '@/hooks/use-comments';
import { useMilestones } from '@/hooks/use-milestones';
import { useDeleteProject, useProjectDetail, useUpdateProjectStage } from '@/hooks/use-project-detail';
import { useAuthStore } from '@/store/auth-store';
import type { ProjectStage } from '@/types/project';
import { Colors } from '@/utils/theme/colors';

const STAGES: ProjectStage[] = ['Idea', 'MVP', 'Scaling', 'Completed'];

function todayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

export default function ProjectDetailScreen() {
  const navigation = useNavigation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const projectId = typeof id === 'string' ? id : id?.[0];

  const session = useAuthStore((s) => s.session);
  const currentUserId = session?.user.id ?? null;

  const { data: detail, isLoading, isError, error } = useProjectDetail(projectId);
  const updateStage = useUpdateProjectStage(projectId, currentUserId);
  const deleteProject = useDeleteProject(projectId, currentUserId);

  const fadeAnim = React.useRef(new Animated.Value(0)).current;

  React.useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 600,
      useNativeDriver: true,
    }).start();
  }, []);

  const {
    data: comments,
    postComment,
    isPosting: isPostingComment,
    deleteComment,
    isDeleting: isDeletingComment,
  } = useComments(projectId);
  const {
    requests,
    myRequest,
    raiseHand,
    isRaising,
    respond,
    isResponding,
    cancelRequest,
    isCancelling,
  } = useCollaboration(projectId, currentUserId);
  const { data: milestones, addMilestone, isAdding, deleteMilestone, isDeleting: isDeletingMilestone } = useMilestones(projectId);

  const [commentBody, setCommentBody] = useState('');
  const [raiseMessage, setRaiseMessage] = useState('');
  const [msTitle, setMsTitle] = useState('');
  const [msDescription, setMsDescription] = useState('');
  const [msDate, setMsDate] = useState(todayIsoDate);

  const isOwner = useMemo(() => {
    if (!currentUserId || !detail) return false;
    return detail.project.owner_id === currentUserId;
  }, [currentUserId, detail]);

  useLayoutEffect(() => {
    const title = detail?.project.title ?? 'Project';
    navigation.setOptions({ title });
  }, [detail?.project.title, navigation]);

  async function onPostComment() {
    if (!currentUserId || !commentBody.trim()) return;
    try {
      await postComment({ authorId: currentUserId, input: { body: commentBody.trim() } });
      setCommentBody('');
    } catch (e) {
      Alert.alert('Comment failed', e instanceof Error ? e.message : 'Unknown error');
    }
  }

  async function onDeleteComment(commentId: string) {
    if (!currentUserId) return;
    Alert.alert('Delete Comment', 'Are you sure you want to delete this comment?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteComment({ commentId, authorId: currentUserId });
          } catch (e) {
            Alert.alert('Delete failed', e instanceof Error ? e.message : 'Unknown error');
          }
        },
      },
    ]);
  }

  async function onRaiseHand() {
    if (!currentUserId) return;
    try {
      await raiseHand({
        requesterId: currentUserId,
        input: { message: raiseMessage.trim() || undefined },
      });
      setRaiseMessage('');
      Alert.alert('Sent', 'The project owner will see your collaboration request.');
    } catch (e) {
      Alert.alert('Could not send request', e instanceof Error ? e.message : 'Unknown error');
    }
  }

  async function onRespond(requestId: string, status: 'accepted' | 'declined') {
    if (!currentUserId) return;
    try {
      await respond({ requestId, ownerId: currentUserId, status });
    } catch (e) {
      Alert.alert('Update failed', e instanceof Error ? e.message : 'Unknown error');
    }
  }

  async function onCancelRequest() {
    if (!currentUserId || !myRequest) return;
    Alert.alert('Cancel Request', 'Are you sure you want to cancel your collaboration request?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Yes, Cancel',
        style: 'destructive',
        onPress: async () => {
          try {
            await cancelRequest({ requestId: myRequest.id, requesterId: currentUserId });
          } catch (e) {
            Alert.alert('Cancel failed', e instanceof Error ? e.message : 'Unknown error');
          }
        },
      },
    ]);
  }

  async function onAddMilestone() {
    if (!currentUserId) return;
    try {
      await addMilestone({
        userId: currentUserId,
        input: {
          title: msTitle.trim(),
          description: msDescription.trim(),
          occurredOn: msDate,
        },
      });
      setMsTitle('');
      setMsDescription('');
      setMsDate(todayIsoDate());
    } catch (e) {
      Alert.alert('Milestone failed', e instanceof Error ? e.message : 'Unknown error');
    }
  }

  async function onDeleteMilestone(milestoneId: string) {
    if (!currentUserId) return;
    Alert.alert('Delete Milestone', 'Are you sure you want to delete this milestone?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteMilestone({ milestoneId, userId: currentUserId });
          } catch (e) {
            Alert.alert('Delete failed', e instanceof Error ? e.message : 'Unknown error');
          }
        },
      },
    ]);
  }

  async function onChangeStage(stage: ProjectStage) {
    try {
      await updateStage.mutateAsync(stage);
    } catch (e) {
      Alert.alert('Update failed', e instanceof Error ? e.message : 'Unknown error');
    }
  }

  async function onDeleteProject() {
    if (!isOwner) {
      Alert.alert('Error', 'Only the project owner can delete this project.');
      return;
    }
    if (Platform.OS === 'web') {
      const ok = globalThis.confirm?.('Are you sure you want to delete this project? This action cannot be undone.') ?? false;
      if (!ok) return;
    }

    Alert.alert('Delete Project', 'Are you sure you want to delete this project? This action cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            console.log('Deleting project:', projectId, 'by user:', currentUserId, 'owner:', detail?.project.owner_id);
            await deleteProject.mutateAsync();
            console.log('Project deleted successfully');
            navigation.goBack();
          } catch (e) {
            console.error('Delete failed:', e);
            Alert.alert('Delete failed', e instanceof Error ? e.message : 'Unknown error');
          }
        },
      },
    ]);
  }

  if (!projectId) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <Text>Invalid project</Text>
      </View>
    );
  }

  if (isLoading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator color={Colors.primary} size="large" />
      </View>
    );
  }

  if (isError || !detail) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', padding: 24 }}>
        <Text style={{ color: '#c00', textAlign: 'center' }}>
          {error instanceof Error ? error.message : 'Project not found'}
        </Text>
      </View>
    );
  }

  const { project, owner } = detail;
  const pendingForOwner = requests.filter((r) => r.status === 'pending');

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: Colors.background }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={88}
    >
      <ScrollView contentContainerStyle={{ paddingBottom: 32 }} keyboardShouldPersistTaps="handled">
        <Animated.View style={{ opacity: fadeAnim }}>
          <View style={{ padding: 16, backgroundColor: Colors.cardBackground, borderBottomWidth: 1, borderBottomColor: Colors.surfaceBorder }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 12 }}>
              <Logo size={40} />
              <Text style={{ fontSize: 20, fontWeight: '700', color: Colors.secondary, letterSpacing: -0.5 }}>
                {project.title}
              </Text>
            </View>
            <Text style={{ fontSize: 12, color: Colors.textSecondary }}>{owner?.username ?? 'Unknown'}</Text>
            <Text style={{ fontSize: 14, color: Colors.primary, fontWeight: '700', marginTop: 4 }}>{project.stage}</Text>
            <Text style={{ fontSize: 16, color: Colors.text, marginTop: 12, lineHeight: 22 }}>{project.description}</Text>
            {project.support_needed ? (
              <Text style={{ marginTop: 10, color: Colors.textSecondary }}>
                <Text style={{ fontWeight: '700' }}>Support: </Text>
                {project.support_needed}
              </Text>
            ) : null}
          </View>

        {isOwner ? (
          <View style={sectionStyle}>
            <Text style={sectionTitle}>Project status</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {STAGES.map((s) => (
                <Pressable
                  key={s}
                  onPress={() => void onChangeStage(s)}
                  disabled={updateStage.isPending}
                  style={({ pressed }) => ({
                    paddingVertical: 8,
                    paddingHorizontal: 12,
                    borderRadius: 999,
                    borderWidth: 2,
                    borderColor: project.stage === s ? Colors.primary : '#ddd',
                    backgroundColor: project.stage === s ? '#E8F8F2' : '#fff',
                    opacity: pressed || updateStage.isPending ? 0.8 : 1,
                  })}
                >
                  <Text style={{ fontWeight: '700', color: project.stage === s ? Colors.primary : '#333' }}>{s}</Text>
                </Pressable>
              ))}
            </View>
            <View style={{ marginTop: 16 }}>
              <Pressable
                onPress={onDeleteProject}
                disabled={deleteProject.isPending}
                style={({ pressed }) => ({
                  backgroundColor: 'rgba(255, 71, 87, 0.1)',
                  padding: 12,
                  borderRadius: 12,
                  borderWidth: 1,
                  borderColor: Colors.error,
                  opacity: pressed || deleteProject.isPending ? 0.8 : 1,
                })}
              >
                <Text style={{ color: Colors.error, textAlign: 'center', fontWeight: '700' }}>
                  {deleteProject.isPending ? 'Deleting...' : 'Delete Project'}
                </Text>
              </Pressable>
            </View>
          </View>
        ) : null}

        {isOwner ? (
          <View style={sectionStyle}>
            <Text style={sectionTitle}>Milestones</Text>
            {(milestones ?? []).map((m) => (
              <View key={m.id} style={milestoneItemStyle}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontWeight: '700', color: Colors.secondary }}>{m.title}</Text>
                    <Text style={{ fontSize: 12, color: '#888', marginTop: 4 }}>
                      {new Date(m.occurred_at).toLocaleDateString()}
                    </Text>
                    <Text style={{ marginTop: 6, color: '#444' }}>{m.description}</Text>
                  </View>
                  <Pressable
                    onPress={() => void onDeleteMilestone(m.id)}
                    disabled={isDeletingMilestone}
                    style={({ pressed }) => ({
                      padding: 4,
                      opacity: pressed || isDeletingMilestone ? 0.8 : 1,
                    })}
                  >
                    <Text style={{ color: Colors.error, fontSize: 12, fontWeight: '700' }}>
                      {isDeletingMilestone ? '...' : 'Delete'}
                    </Text>
                  </Pressable>
                </View>
              </View>
            ))}
            <TextInput
              placeholder="Title"
              value={msTitle}
              onChangeText={setMsTitle}
              style={inputStyle}
              accessibilityLabel="Milestone title"
            />
            <TextInput
              placeholder="Description"
              value={msDescription}
              onChangeText={setMsDescription}
              multiline
              style={[inputStyle, { minHeight: 72 }]}
              accessibilityLabel="Milestone description"
            />
            <TextInput
              placeholder="YYYY-MM-DD"
              value={msDate}
              onChangeText={setMsDate}
              style={inputStyle}
              accessibilityLabel="Milestone date"
            />
            <Pressable
              onPress={() => void onAddMilestone()}
              disabled={isAdding}
              style={({ pressed }) => primaryButton(pressed || isAdding)}
            >
              <Text style={{ color: '#fff', textAlign: 'center', fontWeight: '800' }}>
                {isAdding ? 'Adding…' : 'Add milestone'}
              </Text>
            </Pressable>
          </View>
        ) : (
          <View style={sectionStyle}>
            <Text style={sectionTitle}>Milestones</Text>
            {(milestones ?? []).length === 0 ? (
              <Text style={{ color: '#888' }}>No milestones yet.</Text>
            ) : (
              (milestones ?? []).map((m) => (
                <View key={m.id} style={milestoneItemStyle}>
                  <Text style={{ fontWeight: '700' }}>{m.title}</Text>
                  <Text style={{ fontSize: 12, color: '#888' }}>{new Date(m.occurred_at).toLocaleDateString()}</Text>
                  <Text style={{ marginTop: 6, color: '#444' }}>{m.description}</Text>
                </View>
              ))
            )}
          </View>
        )}

        {!isOwner && session ? (
          <View style={sectionStyle}>
            <Text style={sectionTitle}>Collaborate</Text>
            {myRequest ? (
              <View>
                <Text style={{ color: '#555' }}>
                  Your request: <Text style={{ fontWeight: '700' }}>{myRequest.status}</Text>
                </Text>
                {myRequest.status === 'pending' ? (
                  <Pressable
                    onPress={onCancelRequest}
                    disabled={isCancelling}
                    style={({ pressed }) => ({
                      marginTop: 12,
                      backgroundColor: 'rgba(255, 71, 87, 0.1)',
                      padding: 12,
                      borderRadius: 12,
                      borderWidth: 1,
                      borderColor: Colors.error,
                      opacity: pressed || isCancelling ? 0.8 : 1,
                    })}
                  >
                    <Text style={{ color: Colors.error, textAlign: 'center', fontWeight: '700' }}>
                      {isCancelling ? 'Cancelling...' : 'Cancel Request'}
                    </Text>
                  </Pressable>
                ) : null}
              </View>
            ) : (
              <>
                <TextInput
                  placeholder="Optional message to the owner"
                  value={raiseMessage}
                  onChangeText={setRaiseMessage}
                  multiline
                  style={[inputStyle, { minHeight: 64 }]}
                  accessibilityLabel="Raise hand message"
                />
                <Pressable
                  onPress={() => void onRaiseHand()}
                  disabled={isRaising}
                  style={({ pressed }) => primaryButton(pressed || isRaising)}
                >
                  <Text style={{ color: '#fff', textAlign: 'center', fontWeight: '800' }}>
                    {isRaising ? 'Sending…' : 'Raise hand'}
                  </Text>
                </Pressable>
              </>
            )}
          </View>
        ) : null}

        {isOwner && pendingForOwner.length > 0 ? (
          <View style={sectionStyle}>
            <Text style={sectionTitle}>Collaboration requests</Text>
            {pendingForOwner.map((r) => (
              <View key={r.id} style={milestoneItemStyle}>
                <Text style={{ fontWeight: '700' }}>{r.requester_username ?? r.requester_id}</Text>
                {r.message ? <Text style={{ marginTop: 6, color: '#444' }}>{r.message}</Text> : null}
                <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
                  <Pressable
                    onPress={() => void onRespond(r.id, 'accepted')}
                    disabled={isResponding}
                    style={({ pressed }) => ({
                      flex: 1,
                      padding: 10,
                      borderRadius: 10,
                      backgroundColor: Colors.primary,
                      opacity: pressed ? 0.9 : 1,
                    })}
                  >
                    <Text style={{ color: '#fff', textAlign: 'center', fontWeight: '700' }}>Accept</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => void onRespond(r.id, 'declined')}
                    disabled={isResponding}
                    style={({ pressed }) => ({
                      flex: 1,
                      padding: 10,
                      borderRadius: 10,
                      borderWidth: 1,
                      borderColor: '#ccc',
                      opacity: pressed ? 0.9 : 1,
                    })}
                  >
                    <Text style={{ textAlign: 'center', fontWeight: '700' }}>Decline</Text>
                  </Pressable>
                </View>
              </View>
            ))}
          </View>
        ) : null}

        <View style={sectionStyle}>
          <Text style={sectionTitle}>Comments</Text>
          {(comments ?? []).map((c) => (
            <View key={c.id} style={milestoneItemStyle}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <Text style={{ fontWeight: '700', fontSize: 13 }}>{c.author_username ?? 'User'}</Text>
                {c.author_id === currentUserId ? (
                  <Pressable
                    onPress={() => void onDeleteComment(c.id)}
                    disabled={isDeletingComment}
                    style={({ pressed }) => ({
                      padding: 4,
                      opacity: pressed || isDeletingComment ? 0.8 : 1,
                    })}
                  >
                    <Text style={{ color: Colors.error, fontSize: 12, fontWeight: '700' }}>
                      {isDeletingComment ? '...' : 'Delete'}
                    </Text>
                  </Pressable>
                ) : null}
              </View>
              <Text style={{ marginTop: 6, color: '#333' }}>{c.body}</Text>
              <Text style={{ fontSize: 11, color: '#aaa', marginTop: 6 }}>
                {new Date(c.created_at).toLocaleString()}
              </Text>
            </View>
          ))}
          {session ? (
            <>
              <TextInput
                placeholder="Write a comment"
                value={commentBody}
                onChangeText={setCommentBody}
                multiline
                style={[inputStyle, { minHeight: 72 }]}
                accessibilityLabel="Comment body"
              />
              <Pressable
                onPress={() => void onPostComment()}
                disabled={!commentBody.trim() || isPostingComment}
                style={({ pressed }) => primaryButton(pressed || isPostingComment || !commentBody.trim())}
              >
                <Text style={{ color: '#fff', textAlign: 'center', fontWeight: '800' }}>
                  {isPostingComment ? 'Posting…' : 'Post comment'}
                </Text>
              </Pressable>
            </>
          ) : (
            <Text style={{ color: '#888' }}>Sign in to comment.</Text>
          )}
        </View>
        </Animated.View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const sectionStyle = {
  marginTop: 12,
  marginHorizontal: 16,
  padding: 16,
  backgroundColor: Colors.surface,
  borderRadius: 16,
  borderWidth: 1,
  borderColor: Colors.surfaceBorder,
};

const sectionTitle = {
  fontSize: 16,
  fontWeight: '800' as const,
  color: Colors.secondary,
  marginBottom: 10,
};

const milestoneItemStyle = {
  paddingVertical: 10,
  borderBottomWidth: StyleSheet.hairlineWidth,
  borderBottomColor: Colors.surfaceBorder,
} as const;

const inputStyle = {
  backgroundColor: Colors.inputBackground,
  borderWidth: 1,
  borderColor: Colors.inputBorder,
  borderRadius: 16,
  padding: 16,
  marginBottom: 8,
  fontSize: 16,
  color: Colors.text,
};

function primaryButton(disabled: boolean) {
  return {
    padding: 16,
    borderRadius: 16,
    backgroundColor: disabled ? 'rgba(183, 229, 211, 0.3)' : Colors.primary,
    marginTop: 4,
    ...(Platform.OS === 'web' ? { boxShadow: disabled ? 'none' : `0 4px 8px ${Colors.primary}4d` } : {}),
  };
}
