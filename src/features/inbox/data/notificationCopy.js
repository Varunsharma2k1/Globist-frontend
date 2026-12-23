/** How each notification type reads in the Inbox (icon, colour, sentence). */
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
  Vote,
  MessageSquareReply,
  Users,
  ListPlus,
  CheckCircle2,
  AtSign,
} from 'lucide-react-native';

// Each type's sentence. Rows with `actor: true` start with the person's
// name (shown in bold, Instagram-style), so `text` is only what comes AFTER
// it: "Riya" + " liked your tape.". The others are full sentences.
// Likes get their own vivid red (close to Instagram's heart), brighter
// than the app's `error` red used for warnings.
const LIKE_RED = '#FF3040';

export const COPY = {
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
  // `inert`: just information, so nothing in the row (face, name, row) is tappable.
  traveller_cancelled: {
    icon: UserX,
    tone: 'error',
    actor: true,
    inert: true,
    text: (n) => ` cancelled their ${n.text} booking. Their seats are free again.`,
  },
  // Stays (traveller side): the host cancelled — the server writes the sentence with the refund.
  stay_cancelled: { icon: CalendarX, tone: 'error', actor: true, text: (n) => ` ${n.text}` },
  // Stays: a cancelled stay's refund went through.
  stay_refunded: { icon: CheckCircle2, tone: 'success', text: (n) => n.text },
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
  plan_poll: {
    icon: Vote,
    tone: 'accent',
    actor: true,
    text: (n) => ` started a vote: ${n.text}. Tap to vote.`,
  },
  plan_removed: { icon: UserX, tone: 'error', text: (n) => `You were removed from “${n.text}”.` },
  // Traveller side: a co-traveller joined the pass they shared.
  pass_joined: {
    icon: Users,
    tone: 'success',
    actor: true,
    text: (n) => ` joined your ${n.text} pass 🎒`,
  },
  // @mentioned in the Question-of-the-day discussion.
  qotd_mention: {
    icon: AtSign,
    tone: 'verified',
    actor: true,
    text: (n) => ` mentioned you: ${n.text}`,
  },
};
