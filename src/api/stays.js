import client from './client';
import { absoluteMediaUrl } from '../utils/mediaUrl';
import { withMedia } from './reels';

/**
 * Hostels & stays (server: modules/stays). Host calls go to /agency/stays
 * (the business is found from the login); traveller calls to /stays.
 */
const withPhotos = (s) => (s ? { ...s, photos: (s.photos || []).map(absoluteMediaUrl) } : s);

// Host (business partner with stays on). Photos stay as stored: the editor
// sends them back and the server only accepts its own upload URLs.
export const getMyStays = async () => (await client.get('/agency/stays')).data || [];
export const getMyStay = async (id) => (await client.get(`/agency/stays/${id}`)).data;
export const createMyStay = async (fields) => (await client.post('/agency/stays', fields)).data;
export const updateMyStay = async (id, fields) =>
  (await client.patch(`/agency/stays/${id}`, fields)).data;
/** scope: upcoming | past | cancelled */
export const getStayGuests = async (scope = 'upcoming') =>
  (await client.get('/agency/stays/bookings/list', { params: { scope } })).data || [];
export const cancelStayGuest = async (id) =>
  (await client.post(`/agency/stays/bookings/${id}/cancel`)).data;
/** WhatsApp stay bookings: the host objects (not_my_customer | not_paid | cancelled). */
export const disputeStayGuest = async (id, reason) =>
  (await client.post(`/agency/stays/bookings/${id}/dispute`, { reason })).data;
/** Expiring link to the guest's payment screenshot. */
export const getStayGuestProof = async (id) =>
  (await client.get(`/agency/stays/bookings/${id}/payment-proof`)).data.url;

// Travellers
export const getRegionStays = async (regionKey) =>
  ((await client.get(`/stays/region/${regionKey}`)).data || []).map((s) => ({
    ...s,
    photo: s.photo ? absoluteMediaUrl(s.photo) : null,
  }));
const withCardPhoto = (s) => ({ ...s, photo: s.photo ? absoluteMediaUrl(s.photo) : null });
/** Live stays across India, cheapest first: { items, nextCursor }. room = dorm | private. */
export const searchStays = async ({ q, room, cursor } = {}) => {
  const r = (await client.get('/stays/search', { params: { q: q || undefined, room, cursor } }))
    .data;
  return { items: (r.items || []).map(withCardPhoto), nextCursor: r.nextCursor || null };
};
/** Places with live stays, most first: [{ name, count }] (search chips). */
export const getStayPlaces = async () => (await client.get('/stays/places')).data || [];
/** Live stays by state: [{ name, count, places: [{ name, count }] }] (Home cards). */
export const getStayStates = async () => (await client.get('/stays/states')).data || [];
/** dates optional: { checkIn, checkOut } as YYYY-MM-DD adds `left` per room. */
export const getStay = async (id, dates) =>
  withPhotos((await client.get(`/stays/${id}`, { params: dates || undefined })).data);
/** Night by night: { from, days: [{ date, left, soldOut }] } for the dates picker. */
export const getStayCalendar = async (id, { from, days } = {}) =>
  (await client.get(`/stays/${id}/calendar`, { params: { from, days } })).data;
export const bookStay = async (id, body) => (await client.post(`/stays/${id}/book`, body)).data;
export const getMyStayBookings = async () =>
  ((await client.get('/stays/bookings/mine')).data || []).map((b) => ({
    ...b,
    stay: withPhotos(b.stay),
  }));
/** One of my bookings: stay details (address, times, rules) + invoice fields. */
export const getMyStayBooking = async (id) => {
  const b = (await client.get(`/stays/bookings/${id}`)).data;
  return { ...b, stay: withPhotos(b.stay) };
};
/** "Pay now" for a booking awaiting payment: the same booking with a fresh `checkout`. */
export const resumeStayCheckout = async (id) =>
  (await client.post(`/stays/bookings/${id}/checkout`)).data;
/** What cancelling now refunds (server-worked): { percent, amount, kept, total, refundDays, policy, reasons }. */
export const getStayCancelQuote = async (id) =>
  (await client.get(`/stays/bookings/${id}/cancel-quote`)).data;
/** `expectRefund`: the amount the traveller saw; the server refuses if it has changed since. */
export const cancelMyStay = async (id, { reason, expectRefund } = {}) =>
  (await client.post(`/stays/bookings/${id}/cancel`, { reason, expectRefund })).data;

/** Guest tapes of a stay (its page): only ever tagged from a finished stay booking. */
export const getStayTapes = async (stayId) =>
  ((await client.get(`/reels/stay/${stayId}`)).data || []).map(withMedia);

/**
 * Post Reel params for "Post tape & earn" on a stay booking. The server takes
 * the host and the stay from the booking itself; these are only for display.
 */
export const stayTapeParams = (b) => ({
  stay: {
    bookingId: b._id,
    name: b.stay?.name || 'Your stay',
    hostName: b.host?.name || '',
    location: b.stay?.location || '',
    reward: b.tape?.reward || 0,
    posted: Boolean(b.tape?.posted),
  },
});

/** Calendar day helpers (YYYY-MM-DD, local). */
export const isoDay = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const addDays = (iso, n) => {
  const [y, m, d] = iso.split('-').map(Number);
  return isoDay(new Date(y, m - 1, d + n));
};
/** Cancelled | Completed | Staying now | Upcoming, from today's local date. */
export const stayStatus = (b, today = isoDay(new Date())) =>
  b.status === 'pending'
    ? 'Awaiting payment'
    : b.status === 'requested'
      ? 'Waiting for payment'
      : b.status === 'expired'
        ? 'Expired'
        : b.status === 'disputed'
          ? 'Under review'
          : b.status === 'cancelled'
            ? 'Cancelled'
            : b.checkOut <= today
              ? 'Completed'
              : b.checkIn <= today
                ? 'Staying now'
                : 'Upcoming';
export const prettyDay = (iso) => {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(undefined, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
};

/** WhatsApp bookings: the chat link again, "I've paid", check-in on arrival. */
export const getStayWhatsapp = async (id) =>
  (await client.get(`/stays/bookings/${id}/whatsapp`)).data.whatsappUrl;
export const markStayPaid = async (id, proofKey) =>
  (await client.post(`/stays/bookings/${id}/mark-paid`, proofKey ? { proofKey } : {})).data.booking;
export const checkInStay = async (id, { lat, lng, mocked }) =>
  (await client.post(`/stays/bookings/${id}/check-in`, { lat, lng, mocked })).data;
