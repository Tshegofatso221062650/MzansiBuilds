import { createProjectInputSchema } from '@/services/project/project-input-schema';

describe('createProjectInputSchema', () => {
  it('accepts valid payload', () => {
    const parsed = createProjectInputSchema.parse({
      title: 'My app',
      description: 'A long enough description for validation rules.',
      techStack: ['Expo'],
      stage: 'MVP',
    });
    expect(parsed.stage).toBe('MVP');
  });

  it('rejects short description', () => {
    expect(() =>
      createProjectInputSchema.parse({
        title: 'My app',
        description: 'short',
        techStack: ['Expo'],
        stage: 'Idea',
      }),
    ).toThrow();
  });
});
