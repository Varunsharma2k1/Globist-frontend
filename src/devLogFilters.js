import { LogBox } from 'react-native';

/**
 * Dev warnings we know about and that don't apply to us. Imported FIRST in
 * App.js, so the filter is in place before the code that prints them loads.
 *
 * - expo-notifications in Expo Go on Android: *push* (server) notifications
 *   aren't available there since SDK 53. We only use *local* ones (the
 *   "Posting your tape" upload notification), which still work.
 */
LogBox.ignoreLogs([
  '[expo-notifications] Push notifications (remote notifications) are unavailable',
]);
