/** 18420 → "18.4k", 950 → "950". */
export const compact = (n) => {
  if (n < 1000) return String(n);
  const k = n / 1000;
  return `${k < 10 ? k.toFixed(1).replace(/\.0$/, '') : Math.round(k)}k`;
};

/** Hours → "just now", "5h", "3d". */
export const timeAgo = (hours) => {
  if (hours < 1) return 'just now';
  if (hours < 24) return `${Math.floor(hours)}h`;
  return `${Math.floor(hours / 24)}d`;
};

/** "1 member", "12 members", "1.2K members". */
export const membersLabel = (n) => `${compact(n)} ${n === 1 ? 'member' : 'members'}`;

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/**
 * Dates as "12 – 20 Jun", "28 Jun – 3 Jul".
 *   utc = true  (default): whole days sent as UTC midnight (buddy trips)
 *   utc = false: real times, shown in the phone's time zone (bookings)
 */
export const tripDates = (startIso, endIso, { utc = true } = {}) => {
  const parts = (iso) => {
    const d = new Date(iso);
    return utc
      ? { date: d.getUTCDate(), month: d.getUTCMonth(), year: d.getUTCFullYear() }
      : { date: d.getDate(), month: d.getMonth(), year: d.getFullYear() };
  };
  const s = parts(startIso);
  const e = parts(endIso);
  const day = (p) => `${p.date} ${MONTHS[p.month]}`;
  if (s.month === e.month && s.year === e.year) {
    return s.date === e.date ? day(s) : `${s.date} – ${day(e)}`;
  }
  return `${day(s)} – ${day(e)}`;
};

/** Time left until `iso`: "expires in 5h", "expires in 2d", "expired". */
export const expiresIn = (iso) => {
  const hours = (new Date(iso).getTime() - Date.now()) / 3600000;
  if (hours <= 0) return 'expired';
  if (hours < 1) return 'expires soon';
  return hours < 24 ? `expires in ${Math.floor(hours)}h` : `expires in ${Math.floor(hours / 24)}d`;
};
