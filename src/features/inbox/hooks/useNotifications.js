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

const COPY = {
  like: { icon: Heart, tone: 'error', text: (n) => `${n.who} liked your tape${n.place}.` },
  comment: { icon: MessageCircle, tone: 'ink', text: (n) => `${n.who} commented: "${n.text}"` },
  comment_reply: {
    icon: MessageSquareReply,
    tone: 'ink',
    text: (n) => `${n.who} replied to your comment: "${n.text}"`,
  },
  // Grouped like likes on tapes: "Riya and 3 others liked your comment".
  comment_like: {
    icon: Heart,
    tone: 'error',
    text: (n) => `${n.who} liked your comment: "${n.text}"`,
  },
  follow: {
    icon: UserPlus,
    tone: 'success',
    text: (n) => `${n.who} started following your travels.`,
  },
  booking: { icon: Plane, tone: 'verified', text: (n) => `You're going! ${n.text} is booked.` },
  // Surprise moments: the server writes the full sentence.
  milestone: { icon: PartyPopper, tone: 'accent', text: (n) => n.text },
  trending: { icon: Flame, tone: 'error', text: (n) => n.text },
  // Agency side: someone booked one of your trips.
  new_booking: {
    icon: CalendarCheck,
    tone: 'success',
    text: (n) => `New booking 🎉 ${n.who} booked ${n.text}.`,
  },
  booking_cancelled: {
    icon: CalendarX,
    tone: 'error',
    text: (n) =>
      `${n.who} cancelled your ${n.text} booking. Any points you used are back in your wallet.`,
  },
  // Traveller side: a trip just ended. Tapping opens the rating sheet.
  rate_trip: { icon: Star, tone: 'accent', text: (n) => `How was ${n.text}? Tap to rate it ⭐` },
  // Agency side: a traveller cancelled; their seats are back on sale.
  traveller_cancelled: {
    icon: UserX,
    tone: 'error',
    text: (n) => `${n.who} cancelled their ${n.text} booking. Their seats are free again.`,
  },
  // Traveller side: the agency answered their review.
  rating_reply: {
    icon: MessageSquareReply,
    tone: 'ink',
    text: (n) => `${n.who} replied to your review: “${n.text}”`,
  },
  // Group trip plans (tap opens the plan).
  plan_joined: {
    icon: Users,
    tone: 'success',
    text: (n) => `${n.who} joined your plan “${n.text}”.`,
  },
  plan_item_added: { icon: ListPlus, tone: 'ink', text: (n) => `${n.who} shortlisted ${n.text}.` },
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
    text: (n) => `${n.who} joined your ${n.text} pass 🎒`,
  },
};

/**
 * Who did it. Likes and follows come grouped from the server (one row for
 * many people, with `count`), shown Instagram-style:
 * "Riya", "Riya and Kabir", "Riya and 24 others".
 */
function whoText(n) {
  const first = n.actor?.name || n.actors?.[0]?.name || 'Someone';
  const count = n.count || 1;
  if (count <= 1) return first;
  if (count === 2 && n.actors?.[1]?.name) return `${first} and ${n.actors[1].name}`;
  return `${first} and ${(count - 1).toLocaleString('en-IN')} others`;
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
      return {
        id: n._id,
        icon: c.icon,
        tone: colors[c.tone],
        text: c.text({ who: whoText(n), text: n.text, place }),
        // Grouped rows (likes/follows) show when the LATEST person acted.
        time: formatRelativeTime(new Date(n.lastActivityAt || n.createdAt).getTime()),
        unread: !n.read,
        actor: n.actor,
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
