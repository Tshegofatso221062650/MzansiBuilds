import type { ProjectRow } from '@/types/project';

export interface CommentRow {
  id: string;
  project_id: string;
  author_id: string;
  body: string;
  created_at: string;
}

export interface CommentWithAuthor extends CommentRow {
  author_username: string | null;
}

export type CollaborationStatus = 'pending' | 'accepted' | 'declined' | 'cancelled';

export interface CollaborationRow {
  id: string;
  project_id: string;
  requester_id: string;
  message: string;
  status: CollaborationStatus;
  created_at: string;
  responded_at: string | null;
}

export interface CollaborationWithUser extends CollaborationRow {
  requester_username: string | null;
}

export interface CelebrationItem {
  project: ProjectRow;
  owner: { id: string; username: string; avatar_path: string | null } | null;
}
