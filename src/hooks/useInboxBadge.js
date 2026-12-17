import { useCallback, useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { useAuth } from './useAuth';
import { useChat } from './useChat';
import { getUnreadNotificationCount } from '../api/notifications';

const POLL_MS = 30 * 1000;
const listeners = new Set();

/** Ask the badge to re-count now (e.g. after notifications are marked read). */
export const refreshInboxBadge = () => listeners.forEach((fn) => fn());

/**
 * What the Inbox icon in the nav bar shows. Returns { count, dot, activity }:
 *   count → unread chat messages (live, over the socket). Shown as a number.
 *   dot   → true when there's unread Activity (likes, follows…) but no unread
 *           chats. Shown as a small dot, so busy Activity never turns the
 *           icon into a scary "9+".
 *   activity → how many Activity items are unread (the Inbox's bell shows it).
 * Unread Activity is counted on the server every 30s while the app is open,
 * and again whenever the app comes back to the foreground.
 */
export function useInboxBadge() {
  const { user } = useAuth();
  const { unreadTotal } = useChat();
  const signedIn = Boolean(user && !user.isGuest && user._id);
  const [notifCount, setNotifCount] = useState(0);

  const refresh = useCallback(() => {
    if (!signedIn) return setNotifCount(0);
    getUnreadNotificationCount()
      .then((n) => setNotifCount(Number(n) || 0))
      .catch(() => {});
  }, [signedIn]);

  useEffect(() => {
    refresh();
    listeners.add(refresh);
    const timer = setInterval(() => AppState.currentState === 'active' && refresh(), POLL_MS);
    const sub = AppState.addEventListener('change', (s) => s === 'active' && refresh());
    return () => {
      listeners.delete(refresh);
      clearInterval(timer);
      sub.remove();
    };
  }, [refresh]);

  if (!signedIn) return { count: 0, dot: false, activity: 0 };
  const count = unreadTotal || 0;
  return { count, dot: count === 0 && notifCount > 0, activity: notifCount };
}
