import { getAvatarObjectPath } from '@/services/storage/avatar-path';

describe('avatar upload path', () => {
  it('uses stable path per user', () => {
    expect(getAvatarObjectPath('user-uuid-1')).toBe('user-uuid-1/avatar.jpg');
  });
});
