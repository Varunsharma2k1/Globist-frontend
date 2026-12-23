import { prettyDay } from '../../../api/stays';
import { inr } from './stayForm';

/**
 * Cancellation policies a host can pick (server: stays/stays.refunds.js —
 * the server alone works out refunds; these words are for the picker).
 */
export const POLICY_OPTIONS = [
  { key: 'flexible', label: 'Flexible', summary: 'Full refund up to the day before check-in.' },
  {
    key: 'moderate',
    label: 'Moderate',
    summary: 'Full refund up to 5 days before check-in, then 50% until the day before.',
  },
  {
    key: 'strict',
    label: 'Strict',
    summary: 'Full refund up to 14 days before check-in, 50% up to 7 days before, then no refund.',
  },
];
export const DEFAULT_POLICY = 'moderate';
export const policyOption = (key) => POLICY_OPTIONS.find((p) => p.key === key) || POLICY_OPTIONS[1];

/** "Full refund" / "50% refund" / "No refund" for one dated step from the server. */
export const stepLabel = (percent) =>
  percent >= 100 ? 'Full refund' : percent > 0 ? `${percent}% refund` : 'No refund';

/** "Cancel by Fri 2 Jan" for a step's last day. */
export const stepWhen = (until) => `Cancel by ${prettyDay(until)}`;

/** Released before it was paid online (hold expired, payment failed, or given up): no money moved. */
export const wasUnpaid = (b) => b?.payment?.provider === 'razorpay' && b.payment.status !== 'paid';

/**
 * One line for a cancelled booking's refund, e.g. "Refund ₹1,260 done",
 * "Refund ₹630 on its way", "No refund". Null for bookings cancelled before
 * refunds were recorded.
 */
export function refundLine(refund, booking) {
  if (booking && wasUnpaid(booking)) return 'Nothing was charged';
  if (!refund?.status) return null;
  if (refund.status === 'none') return 'No refund';
  if (refund.status === 'refunded') return `Refund ${inr(refund.amount)} done`;
  if (refund.status === 'failed') return `Refund ${inr(refund.amount)} delayed`;
  return `Refund ${inr(refund.amount)} on its way`;
}
