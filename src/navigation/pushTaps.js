import { useEffect } from 'react';
import * as Notifications from 'expo-notifications';
import { openWhenReady } from './deepLinks';

/**
 * Tapping a TripTape push notification opens the matching place:
 *   a chat message           → the Inbox, on Chats
 *   anything else (likes,
 *   follows, comments…)       → the Activity screen
 *
 * The server puts `type` in every push's data (see the backend's
 * chat.service.js and notifications.service.js). Pushes without a `type`,
 * like the app's own "Posting your tape" notice, are left alone.
 */
function openInboxFor(response) {
  const data = response?.notification?.request?.content?.data;
  if (!data?.type) return;
  if (data.type === 'chat') {
    openWhenReady('MainTabs', { screen: 'InboxTab', params: { tab: 'chat', at: Date.now() } });
  } else {
    openWhenReady('Activity');
  }
}

/** Mount once, next to useDeepLinks(). */
export function usePushTaps() {
  useEffect(() => {
    let sub;
    try {
      // The tap that launched the app from closed…
      Notifications.getLastNotificationResponseAsync?.()
        .then(openInboxFor)
        .catch(() => {});
      // …and taps while it's open or in the background.
      sub = Notifications.addNotificationResponseReceivedListener(openInboxFor);
    } catch {
      // No notifications on this device or build: nothing to do.
    }
    return () => sub?.remove();
  }, []);
}
