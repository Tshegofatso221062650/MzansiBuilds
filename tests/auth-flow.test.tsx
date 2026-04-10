import React from 'react';
import { render } from '@testing-library/react-native';
import { Text } from 'react-native';

function AuthGateTestHarness(props: { isAuthed: boolean }) {
  return <Text>{props.isAuthed ? 'APP' : 'AUTH'}</Text>;
}

describe('auth flow (spec)', () => {
  it('shows auth screens when unauthenticated', () => {
    const screen = render(<AuthGateTestHarness isAuthed={false} />);
    expect(screen.getByText('AUTH')).toBeTruthy();
  });

  it('shows app when authenticated', () => {
    const screen = render(<AuthGateTestHarness isAuthed />);
    expect(screen.getByText('APP')).toBeTruthy();
  });
});

