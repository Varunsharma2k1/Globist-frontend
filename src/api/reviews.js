import client from './client';

/* ---- Star ratings for finished trips (one per booking, editable) ---- */

/** Create or edit the rating for one of my finished bookings (server booking id). */
export const rateBooking = async (bookingId, { stars, text }) =>
  (await client.put(`/reviews/booking/${bookingId}`, { stars, text })).data;

/** { [serverBookingId]: { stars, text } } */
export const getMyRatings = async () => (await client.get('/reviews/mine')).data || {};

/** Trips I posted a tape for but haven't rated: [{ bookingId, tripName, agencyName }] (must rate). */
export const getRequiredRatings = async () => (await client.get('/reviews/required')).data || [];

/** { average, count, breakdown: {1..5}, ratings: [{ user, trip, stars, text, createdAt }], hasMore } */
export const getAgencyRatings = async (agencyId, { before } = {}) =>
  (await client.get(`/reviews/agency/${agencyId}/ratings`, { params: { before } })).data;

/** Agency owner: reply to a rating on its page ('' removes the reply). @returns {{ reply }} */
export const replyToRating = async (ratingId, text) =>
  (await client.put(`/reviews/ratings/${ratingId}/reply`, { text })).data;
