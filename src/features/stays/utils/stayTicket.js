import { boardsIn } from '../../profile/utils/ticketModel';
import { absoluteMediaUrl } from '../../../utils/mediaUrl';
import { stayStatus } from '../../../api/stays';
import { refundLine } from './stayPolicy';
import { inr } from './stayForm';

/** "2026-01-12" → that day at midnight India time (where every stay is). */
const istDay = (iso) => (iso ? new Date(`${iso}T00:00:00+05:30`) : null);
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/** "2026-01-12" → { date: "12 Jan", day: "Mon" } (calendar day, no zone maths). */
function dayParts(iso) {
  if (!iso) return { date: '—', day: '' };
  const [y, m, d] = iso.split('-').map(Number);
  return { date: `${d} ${MONTHS[m - 1]}`, day: DAYS[new Date(y, m - 1, d).getDay()] };
}

/** "12:00" → "12 PM", "10:30" → "10:30 AM". */
export function clock(hhmm) {
  const [h, m] = String(hhmm || '')
    .split(':')
    .map(Number);
  if (Number.isNaN(h)) return '';
  const hr = h % 12 || 12;
  return `${hr}${m ? `:${String(m).padStart(2, '0')}` : ''} ${h < 12 ? 'AM' : 'PM'}`;
}

/** "Check-in today" / "Check-in tomorrow" / "Check-in in 5 days". */
function countdown(verb, when, now) {
  const n = boardsIn(when, now);
  if (!n) return '';
  return n === 'Today' || n === 'Tomorrow' ? `${verb} ${n.toLowerCase()}` : `${verb} in ${n}`;
}

const WARN = new Set(['Awaiting payment', 'Waiting for payment', 'Under review']);

/**
 * A stay booking shaped for the reservation card in My bookings: photo with
 * a status pill, name, host · place, check-in / check-out blocks with times,
 * then room + total and one action or stamp.
 */
export function toStayTicket(b, now = new Date()) {
  const status = stayStatus(b);
  const kind =
    status === 'Cancelled' || status === 'Expired'
      ? 'cancelled'
      : status === 'Completed'
        ? 'completed'
        : 'upcoming';
  const warn = WARN.has(status);
  const stayingNow = status === 'Staying now';
  const inDay = dayParts(b.checkIn);
  const outDay = dayParts(b.checkOut);
  const inTime = clock(b.stay?.checkInTime || '12:00');
  const outTime = clock(b.stay?.checkOutTime || '10:00');
  const photo = b.stay?.photos?.[0];
  const nights = b.nights || 0;

  let left = '';
  if (kind === 'upcoming' && !warn)
    left = stayingNow
      ? countdown('Check-out', istDay(b.checkOut), now)
      : countdown('Check-in', istDay(b.checkIn), now);

  return {
    key: String(b._id),
    kind,
    status,
    warn,
    title: b.stay?.name || 'Stay',
    where: [b.host?.name, b.stay?.location].filter(Boolean).join(' · '),
    cover: photo ? absoluteMediaUrl(photo) || photo : null,
    checkIn: { ...inDay, time: inTime ? `from ${inTime}` : '' },
    checkOut: { ...outDay, time: outTime ? `by ${outTime}` : '' },
    nights: nights ? `${nights} ${nights === 1 ? 'night' : 'nights'}` : '',
    room: `${b.units || 1} × ${b.roomName || 'Room'}`,
    total: inr(b.totalAmount),
    countdown: left,
    refund: kind === 'cancelled' ? refundLine(b.refund, b) : null,
    tapePosted: Boolean(b.tape?.posted),
    canTape: kind === 'completed' && Boolean(b.tape?.open && !b.tape.posted && !b.tape.used),
    reward: b.tape?.reward || 0,
    a11y: `${b.stay?.name || 'Stay'}, ${status}, ${inDay.date} to ${outDay.date}. Opens booking details`,
    booking: b,
  };
}
