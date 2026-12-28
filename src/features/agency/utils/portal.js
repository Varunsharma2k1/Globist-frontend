// Shared bits for the agency's own screens.
// Mountains only for now; an agency/trip can have several.
export const IMAGE_TYPES = ['mountain', 'snow', 'valley'];
/** Saved styles -> the ones we still offer (defaults to mountain). */
export const pickStyles = (obj) => {
  const list = (obj?.imageTypes?.length ? obj.imageTypes : [obj?.imageType]).filter((t) =>
    IMAGE_TYPES.includes(t)
  );
  return list.length ? list : ['mountain'];
};
export const CATEGORIES = [
  'Treks',
  'Adventure',
  'Luxury',
  'City Tours',
  'Camping',
  'Road Trips',
  'Spiritual',
  'Wildlife',
];
export const DIFFICULTIES = ['easy', 'moderate', 'hard'];

export const TRIP_STATUS = {
  live: { label: 'LIVE', variant: 'success' },
  draft: { label: 'DRAFT', variant: 'default' },
  paused: { label: 'PAUSED', variant: 'primary' },
};

export const BOOKING_STATUS = {
  confirmed: { label: 'CONFIRMED', variant: 'success' },
  pending: { label: 'AWAITING PAYMENT', variant: 'primary' },
  requested: { label: 'WAITING FOR PAYMENT', variant: 'primary' },
  disputed: { label: 'UNDER REVIEW', variant: 'default' },
  expired: { label: 'EXPIRED', variant: 'default' },
  completed: { label: 'COMPLETED', variant: 'default' },
  cancelled: { label: 'CANCELLED', variant: 'default' },
};

export const inr = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;
export const shortDate = (iso) =>
  iso
    ? new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
    : '—';
export const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : '');

/** "a, b\nc" -> ['a','b','c'] and back, for list fields edited as text. */
export const toLines = (text) =>
  String(text || '')
    .split('\n')
    .map((x) => x.trim())
    .filter(Boolean);
export const fromLines = (list) => (list || []).join('\n');

// Trip listing form (mirrors the server's checks in agencyPortal.validate.js).
export const TRIP_TAGS = [
  'Trekking',
  'Camping',
  'Hotel stay',
  'Meals',
  'Transfers',
  'Sightseeing',
  'Snow',
  'Bonfire',
  'Paragliding',
  'Rafting',
];
export const MEALS = ['breakfast', 'lunch', 'dinner'];
export const OCCUPANCIES = ['quad', 'triple', 'double', 'single'];
export const GST_RATES = [0, 5, 12, 18];
export const DEPARTURE_STATUS = {
  open: 'Seats available',
  filling_fast: 'Filling fast',
  sold_out: 'Sold out',
};

const pad = (n) => String(n).padStart(2, '0');
/** Date / ISO from the phone's calendar -> 'YYYY-MM-DD' (the local day picked). */
export const localDay = (value) => {
  const d = new Date(value);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};
/** 'YYYY-MM-DD' -> local-midnight Date (for the calendar), or null. */
export const dayToDate = (day) => {
  if (!day) return null;
  const [y, m, d] = day.split('-').map(Number);
  return new Date(y, m - 1, d);
};
/** 'YYYY-MM-DD' + n days. */
export const addDay = (day, n) => {
  const d = dayToDate(day);
  d.setDate(d.getDate() + n);
  return localDay(d);
};
