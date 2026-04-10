import { createCommentInputSchema } from '@/services/comments/comment-input-schema';
import { createMilestoneInputSchema } from '@/services/milestones/milestone-input-schema';
import { raiseHandInputSchema } from '@/services/collaboration/collaboration-input-schema';

describe('interaction input schemas', () => {
  it('validates comment body', () => {
    expect(createCommentInputSchema.parse({ body: 'Hello' }).body).toBe('Hello');
  });

  it('validates milestone date format', () => {
    const parsed = createMilestoneInputSchema.parse({
      title: 'Ship v1',
      description: 'We launched',
      occurredOn: '2026-04-08',
    });
    expect(parsed.occurredOn).toBe('2026-04-08');
  });

  it('allows empty raise-hand message', () => {
    expect(raiseHandInputSchema.parse({}).message).toBeUndefined();
  });
});
