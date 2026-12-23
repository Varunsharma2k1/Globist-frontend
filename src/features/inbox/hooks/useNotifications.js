import { useCallback, useRef, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { getNotificationsPage, markNotificationsRead } from '../../../api/notifications';
import { appendPage, refreshFirstPage, timeOf } from '../../../utils/pagedList';
import { COPY } from '../data/notificationCopy';

// Newest activity first, like the server sorts them.
const activityOf = (n) => timeOf(n.lastActivityAt || n.createdAt);
const SAVED = 30; // notifications kept in the saved copy (the first page)
import { refreshInboxBadge } from '../../../hooks/useInboxBadge';
import { formatRelativeTime } from '../../reels/utils/reelFormat';
import { absoluteMediaUrl } from '../../../utils/mediaUrl';
import { useAuth } from '../../../hooks/useAuth';
import { loadUserCaches, peekUserCache, writeUserCache } from '../../../utils/userCache';

/**
 * Splits the list into Instagram-style sections by the day it happened:
 * Today, Last 7 days, Last 30 days, Older. Empty sections are
 * dropped. The list is already newest-first, so each section stays in order.
 */
const SECTIONS = ['Today', 'Last 7 days', 'Last 30 days', 'Older'];

function sectionFor(timeMs) {
  const DAY = 24 * 60 * 60 * 1000;
  const today = new Date();
  today.setHours(0, 0, 0, 0); // midnight, on the phone's own clock
  const midnight = today.getTime();
  if (timeMs >= midnight) return 'Today';
  if (timeMs >= midnight - 7 * DAY) return 'Last 7 days';
  if (timeMs >= midnight - 30 * DAY) return 'Last 30 days';
  return 'Older';
}

export function groupBySection(notifications) {
  const buckets = new Map(SECTIONS.map((title) => [title, []]));
  notifications.forEach((n) => buckets.get(sectionFor(n.timeMs)).push(n));
  return SECTIONS.filter((title) => buckets.get(title).length).map((title) => ({
    title,
    data: buckets.get(title),
  }));
}

/**
 * Who did it, as pieces the row can make tappable. Likes and follows come
 * grouped from the server (one row for many people, with `count`), shown
 * Instagram-style: "Riya", "Riya and Kabir", "Riya and 24 others".
 *
 * Each piece is { text, person? }. A piece WITH a person is a name: the row
 * draws it bold and tapping it opens that person's profile. " and " and
 * "24 others" have no person (tapping them acts like tapping the row).
 */
function whoParts(n) {
  const firstPerson = n.actor || n.actors?.[0] || null;
  const first = {
    text: firstPerson?.name || 'Someone',
    person: firstPerson?._id ? firstPerson : null,
  };
  const count = n.count || 1;
  if (count <= 1) return [first];
  const second = n.actors?.[1];
  if (count === 2 && second?.name) {
    return [first, { text: ' and ' }, { text: second.name, person: second }];
  }
  return [first, { text: ' and ' }, { text: `${(count - 1).toLocaleString('en-IN')} others` }];
}

/**
 * Inbox → Notifications from the server (likes, comments, follows,
 * bookings). Shows the list saved on the phone at once (utils/userCache),
 * then refreshes it from the server every time the Inbox is opened;
 * `markRead()` clears the unread dots once you've looked.
 *
 * Paged with a cursor, 30 at a time: `loadMore()` (call it near the end of
 * the list) adds the next page; `hasMore` says whether there is one.
 */
export function useNotifications(signedIn, colors) {
  const { user } = useAuth();
  const userId = signedIn && user?._id ? String(user._id) : null;
  const [raw, setRaw] = useState(() => peekUserCache('notifications', userId) || []);
  const [loading, setLoading] = useState(false);

  // Keep the list and its saved copy (first page only) in step.
  const save = useCallback(
    (list) => {
      setRaw(list);
      writeUserCache('notifications', userId, list.slice(0, SAVED));
    },
    [userId]
  );

  // Paging: where the next page starts (null = the end), pages loaded so far.
  const paging = useRef({ nextCursor: null, pagesLoaded: 0, loading: false });
  const [hasMore, setHasMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);

  /** Add the next page of older notifications. Safe to call often. */
  const loadMore = useCallback(async () => {
    const p = paging.current;
    if (!userId || p.loading || !p.nextCursor) return;
    p.loading = true;
    setLoadingMore(true);
    try {
      const page = await getNotificationsPage({ cursor: p.nextCursor });
      setRaw((list) => appendPage(list, page.notifications));
      p.nextCursor = page.nextCursor;
      p.pagesLoaded += 1;
      setHasMore(Boolean(page.nextCursor));
    } catch {
      // Offline: the next scroll tries again.
    } finally {
      p.loading = false;
      setLoadingMore(false);
    }
  }, [userId]);

  useFocusEffect(
    useCallback(() => {
      if (!userId) {
        setRaw([]);
        paging.current = { nextCursor: null, pagesLoaded: 0, loading: false };
        setHasMore(false);
        return undefined;
      }
      let alive = true;
      // Saved copy not in memory yet (the app just started)? Read it from
      // disk; it shows unless the server's list wins the race.
      let fresh = false;
      loadUserCaches(userId).then(() => {
        const saved = peekUserCache('notifications', userId);
        if (alive && !fresh && saved) setRaw(saved);
      });
      setLoading(true);
      getNotificationsPage()
        .then((page) => {
          fresh = true;
          if (!alive) return;
          // Scrolled into older pages already? Keep them below the new first page.
          const p = paging.current;
          const loadedMore = p.pagesLoaded > 1;
          setRaw((list) => {
            const next = refreshFirstPage(list, page.notifications, {
              loadedMore,
              sortValue: activityOf,
            });
            writeUserCache('notifications', userId, next.slice(0, SAVED));
            return next;
          });
          if (!loadedMore) {
            p.nextCursor = page.nextCursor;
            p.pagesLoaded = 1;
            setHasMore(Boolean(page.nextCursor));
          }
        })
        .catch(() => {})
        .finally(() => alive && setLoading(false));
      return () => {
        alive = false;
      };
    }, [userId])
  );

  const markRead = useCallback(() => {
    if (!raw.some((n) => !n.read)) return;
    markNotificationsRead()
      .then(refreshInboxBadge)
      .catch(() => {});
    save(raw.map((n) => ({ ...n, read: true })));
  }, [raw, save]);

  const notifications = raw
    .filter((n) => COPY[n.type])
    .map((n) => {
      const c = COPY[n.type];
      const place = n.reel?.location ? ` from ${n.reel.location.split(',')[0]}` : '';
      // Grouped rows (likes/follows) are dated by when the LATEST person acted.
      const timeMs = new Date(n.lastActivityAt || n.createdAt).getTime();
      // Who to picture on the left: up to two faces (the second one is
      // stacked behind, for "Riya and 24 others"). Falls back to `actor`
      // for one-off rows, which have no `actors` list.
      const people = (n.actors?.length ? n.actors : n.actor ? [n.actor] : []).slice(0, 2);
      return {
        id: n._id,
        type: n.type,
        icon: c.icon,
        tone: colors[c.tone] ?? c.tone, // a theme colour name, or a colour itself
        who: c.actor ? whoParts(n) : null, // bold, tappable names; null for system rows
        text: c.text({ text: n.text, place }),
        time: formatRelativeTime(timeMs),
        timeMs,
        unread: !n.read,
        inert: !!c.inert, // info-only row: no taps at all
        actor: n.actor,
        people: people.filter((p) => p?._id), // the faces shown, as full person objects
        avatars: people.map((p) => ({
          id: String(p._id),
          name: p.name || '',
          uri: absoluteMediaUrl(p.avatar),
        })),
        // The tape this is about, shown on the right (likes, comments…).
        reelId: n.reel?._id ? String(n.reel._id) : null,
        thumb: absoluteMediaUrl(n.reel?.thumbnailUrl),
        questionId: n.type === 'qotd_mention' && n.question ? String(n.question) : null,
        // Stay cancelled / refunded: opens My stays.
        stays: n.type === 'stay_cancelled' || n.type === 'stay_refunded',
        planId:
          n.type.startsWith('plan_') && n.type !== 'plan_removed' && n.plan ? String(n.plan) : null,
        rate:
          n.type === 'rate_trip' && n.booking?._id
            ? {
                bookingId: String(n.booking._id),
                tripName: n.booking.trip?.name || 'your trip',
                agencyName: n.booking.agency?.name || '',
              }
            : null,
      };
    });

  return { notifications, loading, markRead, hasMore, loadingMore, loadMore };
}

export default useNotifications;
