import { useCallback, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import {
  Heart,
  MessageCircle,
  UserPlus,
  Plane,
  PartyPopper,
  Flame,
  CalendarCheck,
  CalendarX,
  Star,
  UserX,
  MessageSquareReply,
  Users,
  ListPlus,
  CheckCircle2,
} from 'lucide-react-native';
import { getNotifications, markNotificationsRead } from '../../../api/notifications';
import { refreshInboxBadge } from '../../../hooks/useInboxBadge';
import { formatRelativeTime } from '../../reels/utils/reelFormat';
import { absoluteMediaUrl } from '../../../utils/mediaUrl';

// Each type's sentence. Rows with `actor: true` start with the person's
// name (shown in bold, Instagram-style), so `text` is only what comes AFTER
// it: "Riya" + " liked your tape.". The others are full sentences.
// Likes get their own vivid red (close to Instagram's heart), brighter
// than the app's `error` red used for warnings.
const LIKE_RED = '#FF3040';

const COPY = {
  like: { icon: Heart, tone: LIKE_RED, actor: true, text: (n) => ` liked your tape${n.place}.` },
  comment: {
    icon: MessageCircle,
    tone: 'verified',
    actor: true,
    text: (n) => ` commented: ${n.text}`,
  },
  comment_reply: {
    icon: MessageSquareReply,
    tone: 'verified',
    actor: true,
    text: (n) => ` replied to your comment: ${n.text}`,
  },
  // Grouped like likes on tapes: "Riya and 3 others liked your comment".
  comment_like: {
    icon: Heart,
    tone: LIKE_RED,
    actor: true,
    text: (n) => ` liked your comment: ${n.text}`,
  },
  follow: { icon: UserPlus, tone: 'success', actor: true, text: () => ' started following you.' },
  booking: { icon: Plane, tone: 'verified', text: (n) => `You're going! ${n.text} is booked.` },
  // Surprise moments: the server writes the full sentence.
  milestone: { icon: PartyPopper, tone: 'accent', text: (n) => n.text },
  trending: { icon: Flame, tone: 'error', text: (n) => n.text },
  // Agency side: someone booked one of your trips.
  new_booking: {
    icon: CalendarCheck,
    tone: 'success',
    actor: true,
    text: (n) => ` booked ${n.text} 🎉`,
  },
  booking_cancelled: {
    icon: CalendarX,
    tone: 'error',
    actor: true,
    text: (n) => ` cancelled your ${n.text} booking. Any points you used are back in your wallet.`,
  },
  // Traveller side: a trip just ended. Tapping opens the rating sheet.
  rate_trip: { icon: Star, tone: 'accent', text: (n) => `How was ${n.text}? Tap to rate it ⭐` },
  // Agency side: a traveller cancelled; their seats are back on sale.
  traveller_cancelled: {
    icon: UserX,
    tone: 'error',
    actor: true,
    text: (n) => ` cancelled their ${n.text} booking. Their seats are free again.`,
  },
  // Traveller side: the agency answered their review.
  rating_reply: {
    icon: MessageSquareReply,
    tone: 'verified',
    actor: true,
    text: (n) => ` replied to your review: ${n.text}`,
  },
  // Group trip plans (tap opens the plan).
  plan_joined: {
    icon: Users,
    tone: 'success',
    actor: true,
    text: (n) => ` joined your plan “${n.text}”.`,
  },
  plan_item_added: {
    icon: ListPlus,
    tone: 'verified',
    actor: true,
    text: (n) => ` shortlisted ${n.text}.`,
  },
  plan_decided: {
    icon: CheckCircle2,
    tone: 'accent',
    text: (n) => `It's decided: ${n.text} 🎒 Tap to book your seat.`,
  },
  plan_removed: { icon: UserX, tone: 'error', text: (n) => `You were removed from “${n.text}”.` },
  // Traveller side: a co-traveller joined the pass they shared.
  pass_joined: {
    icon: Users,
    tone: 'success',
    actor: true,
    text: (n) => ` joined your ${n.text} pass 🎒`,
  },
};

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
 * bookings). Refreshes when the Inbox is opened; `markRead()` clears the
 * unread dots once you've looked.
 */
export function useNotifications(signedIn, colors) {
  const [raw, setRaw] = useState([]);
  const [loading, setLoading] = useState(false);

  useFocusEffect(
    useCallback(() => {
      if (!signedIn) {
        setRaw([]);
        return undefined;
      }
      let alive = true;
      setLoading(true);
      getNotifications()
        .then((list) => alive && setRaw(list))
        .catch(() => {})
        .finally(() => alive && setLoading(false));
      return () => {
        alive = false;
      };
    }, [signedIn])
  );

  const markRead = useCallback(() => {
    if (!raw.some((n) => !n.read)) return;
    markNotificationsRead()
      .then(refreshInboxBadge)
      .catch(() => {});
    setRaw((list) => list.map((n) => ({ ...n, read: true })));
  }, [raw]);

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

  return { notifications, loading, markRead };
}

export default useNotifications;
