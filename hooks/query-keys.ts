export const projectDetailKey = (projectId: string) => ['project-detail', projectId] as const;

export const commentsKey = (projectId: string) => ['comments', projectId] as const;

export const collabKey = (projectId: string) => ['collaboration', projectId] as const;

export const myCollabKey = (projectId: string, requesterId: string) =>
  ['my-collab', projectId, requesterId] as const;

export const milestonesKey = (projectId: string) => ['milestones', projectId] as const;

export const celebrationKey = ['celebration-wall'] as const;
