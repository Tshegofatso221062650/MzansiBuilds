import { Alert, Platform } from 'react-native';

/**
 * RN Web's Alert can be easy to miss; duplicate critical messages to the console on web.
 */
export function showAuthMessage(title: string, message?: string): void {
  if (Platform.OS === 'web' && typeof message === 'string') {
    // eslint-disable-next-line no-console
    console.log(`[auth] ${title}: ${message}`);
  }
  Alert.alert(title, message);
}
