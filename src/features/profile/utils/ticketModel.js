import { getCoverImage } from '../../../data/coverImages';
import { absoluteMediaUrl } from '../../../utils/mediaUrl';

/**
 * Turns a My Trips row (on-device ledger booking and/or server booking) into
 * one flat "ticket" the boarding-pass UI renders. Dates are shown in India
 * time (where every trip runs), whatever the phone's zone.
 */
const IST_MS = 330 * 60000;
const DAY = 86400000;
const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
const LONG = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const toDate = (v) => {
  if (!v) return null;
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? null : d;
};
const ist = (d) => new Date(d.getTime() + IST_MS);
/** "22 DEC" */
export const shortDay = (d) => (d ? `${ist(d).getUTCDate()} ${MONTHS[ist(d).getUTCMonth()]}` : '—');
/** "2 Nov 2026" */
export const fullDay = (d) =>
  d
    ? `${ist(d).getUTCDate()} ${LONG[ist(d).getUTCMonth()].slice(0, 3)} ${ist(d).getUTCFullYear()}`
    : '';
const longDay = (d) => (d ? `${ist(d).getUTCDate()} ${LONG[ist(d).getUTCMonth()]}` : '');
const dayIndex = (d) => Math.floor(ist(d).getTime() / DAY);

/** "Today" / "Tomorrow" / "7 days" until the trip starts. */
export function boardsIn(start, now = new Date()) {
  if (!start) return '';
  const n = dayIndex(start) - dayIndex(now);
  if (n <= 0) return 'Today';
  if (n === 1) return 'Tomorrow';
  return `${n} days`;
}

const daysLabel = (days) => {
  const d = parseInt(days, 10) || 0;
  if (d <= 0) return '';
  return d === 1 ? '1D' : `${d}D / ${d - 1}N`;
};

/**
 * @param {object} row  from useMyTrips: { ledger?, server?, invoice }
 * @param {object} opts { ratings, cancelledIds, now }
 */
export function toTicket(
  row,
  { ratings = {}, cancelledIds = new Set(), now = new Date(), me = null } = {}
) {
  const lb = row.ledger;
  const sb = row.server;
  const trip = sb?.trip || lb?.trip || row.invoice?.trip || {};
  const serverId = sb?._id || lb?.backendId || null;
  const start = toDate(lb?.startDate || sb?.checkIn);
  const end = toDate(lb?.endDate || sb?.endDate || sb?.checkOut);
  const status = lb?.status || sb?.status;

  let kind = 'upcoming';
  const expired = sb?.status === 'expired';
  if (
    status === 'cancelled' ||
    sb?.status === 'cancelled' ||
    expired ||
    cancelledIds.has(serverId)
  ) {
    kind = 'cancelled';
  } else if (sb?.status === 'requested') {
    kind = 'upcoming'; // still waiting for "I've paid", even if the date slipped by
  } else if (status === 'completed' || sb?.status === 'completed' || (end && end < now)) {
    kind = 'completed';
  }

  const title = trip.title || trip.name || row.invoice?.package?.name || 'Trip';
  const travellers = sb?.travellers || lb?.travelersCount || row.invoice?.travelers || 1;
  // Shared passes: who's on it. Booker sees themselves first; a co-traveller
  // sees the booker first. Only first names and avatars come from the server.
  const companion = sb?.role === 'companion';
  const companions = sb?.companions || [];
  const group = companion
    ? [sb.owner, ...companions].filter(Boolean)
    : [me, ...companions].filter(Boolean);
  // Trip-day check-in: from the departure day to the last day (India time), confirmed only.
  const today = dayIndex(now);
  const onTrip =
    sb?.status === 'confirmed' && start && end && dayIndex(start) <= today && today <= dayIndex(end);
  const checkedIn = Boolean(sb?.myCheckin?.passed);
  const canCheckIn = kind === 'upcoming' && onTrip && !checkedIn;
  let chip = 'CONFIRMED';
  let chipWarn = false;
  if (sb?.status === 'requested') [chip, chipWarn] = ['REQUESTED · WAITING FOR PAYMENT', true];
  else if (sb?.status === 'disputed') [chip, chipWarn] = ['UNDER REVIEW', true];
  else if (canCheckIn) chip = 'CHECK IN TODAY';
  else if (checkedIn) chip = 'CHECKED IN ✓';
  else if (companion) chip = `UPCOMING · WITH ${String(sb.owner?.name || '').toUpperCase()}`;
  else if (sb?.paymentStatus === 'due') [chip, chipWarn] = ['UPCOMING · PAYMENT DUE', true];
  const cover = sb?.coverUrl ? absoluteMediaUrl(sb.coverUrl) : getCoverImage(trip);

  return {
    key: companion ? `pass-${serverId}` : String(lb?._id || serverId || row.invoice?._id),
    kind,
    title,
    operator: sb?.operator?.name || trip.agency?.name || lb?.agency?.name || '',
    verified: Boolean(sb?.operator?.verified ?? trip.agency?.isVerified),
    state: sb?.state || trip.region?.name || '',
    cover,
    start,
    end,
    startLabel: shortDay(start),
    endLabel: shortDay(end),
    durationLabel: sb?.durationLabel || daysLabel(trip.duration),
    travellers,
    boardsIn: boardsIn(start, now),
    chip,
    chipWarn,
    canCheckIn,
    checkedIn,
    // WhatsApp booking: seats held until they tap "I've paid".
    awaitingPayment: sb?.status === 'requested' && sb?.role !== 'companion',
    holdExpiresAt: sb?.holdExpiresAt || null,
    code: sb?.code || '',
    agencyName: sb?.operator?.name || trip.agency?.name || '',
    expired,
    underReview: sb?.status === 'disputed',
    paymentDue: sb?.paymentStatus === 'due' && sb?.status !== 'requested',
    refundStatus:
      kind === 'cancelled' && !expired ? sb?.refundStatus || (lb ? 'refunded' : null) : null,
    tapePosted: Boolean(lb?.reelId) || sb?.myTapeSlot === 'used',
    // Server bookings (WhatsApp flow): this person's own tape slot is free.
    canPostTape: !lb && sb?.myTapeSlot === 'free',
    rating: serverId && sb?.role !== 'companion' ? ratings[serverId] || null : null,
    ledgerId: lb?._id || null,
    serverId,
    tripId: trip._id || null,
    invoice: companion ? null : row.invoice,
    companion,
    ownerName: companion ? sb.owner?.name || '' : '',
    group,
    // Booker of an upcoming, server-backed trip with seats still to fill.
    canInvite:
      !companion && kind === 'upcoming' && Boolean(serverId) && companions.length < travellers - 1,
    a11y: `${title}, ${kind}, ${longDay(start)} to ${longDay(end)}, ${travellers} ${
      travellers === 1 ? 'traveller' : 'travellers'
    }, ${companion ? 'opens trip' : 'opens invoice'}`,
  };
}

const RANK = { upcoming: 0, completed: 1, cancelled: 2 };
const time = (d) => (d ? d.getTime() : 0);

/** Upcoming (soonest first), then completed and cancelled (newest first). */
export function sortTickets(list) {
  return [...list].sort((a, b) => {
    if (RANK[a.kind] !== RANK[b.kind]) return RANK[a.kind] - RANK[b.kind];
    return a.kind === 'upcoming' ? time(a.start) - time(b.start) : time(b.start) - time(a.start);
  });
}
