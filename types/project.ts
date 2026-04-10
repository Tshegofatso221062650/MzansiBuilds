export type ProjectStage = 'Idea' | 'MVP' | 'Scaling' | 'Completed';

export interface ProjectRow {
  id: string;
  owner_id: string;
  title: string;
  description: string;
  tech_stack: string[];
  stage: ProjectStage;
  support_needed: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface MilestoneRow {
  id: string;
  project_id: string;
  author_id: string;
  title: string;
  description: string;
  occurred_at: string;
  created_at: string;
}

export interface FeedOwnerSnippet {
  id: string;
  username: string;
  avatar_path: string | null;
}

export interface FeedItem {
  project: ProjectRow;
  owner: FeedOwnerSnippet | null;
  latestMilestone: MilestoneRow | null;
}
