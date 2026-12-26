import client from './client';
import { normalizeTrip, normalizeBooking } from './normalize';
import { isHiddenTrip } from '../data/hiddenRegions';

/**
 * Trips & Bookings API Service
 *
 * Provides methods for fetching handcrafted travel packages, single trip details,
 * creating bookings, and retrieving user bookings.
 */

/**
 * Fetches explore packages and handcrafted trips.
 * @returns {Promise<{trips: Array}>}
 */
export const getExploreTrips = async () => {
  // The API defaults to 20 trips; Explore filters client-side, so ask for
  // the whole catalogue.
  const response = await client.get('/trips', { params: { limit: 100 } });
  // Real trips only (MongoDB), minus regions the app isn't listing right now.
  const trips = (response.data || []).map(normalizeTrip);
  return { trips: trips.filter((t) => !isHiddenTrip(t)) };
};

/**
 * Fetches details for a single trip package by ID.
 * Backend returns { trip, relatedTrips } — unwrapped here so callers can
 * keep treating the result as the trip itself.
 * @param {string} tripId
 * @returns {Promise<Object>}
 */
export const getTripById = async (tripId) => {
  const response = await client.get(`/trips/${tripId}`);
  return {
    ...normalizeTrip(response.data.trip),
    relatedTrips: (response.data.relatedTrips || []).map(normalizeTrip),
  };
};

/**
 * Creates a new trip reservation booking.
 * Backend requires checkIn/checkOut (not a single date) and computes the
 * price itself — checkOut defaults to the day after checkIn since the UI
 * only collects one travel date for now.
 * `referredBy` is the creator's user id when the booking started from a reel;
 * the backend owns validating it and awarding any commission.
 * @param {Object} bookingData - ({ tripId, travelersCount, startDate, paymentMethod, referredBy })
 * @returns {Promise<Object>}
 */
export const createBooking = async (bookingData) => {
  // The server computes the return date from the trip's length.
  const response = await client.post(
    '/bookings',
    {
      tripId: bookingData.tripId,
      checkIn: bookingData.startDate,
      adults: bookingData.travelersCount,
      occupancy: bookingData.occupancy,
      paymentMethod: bookingData.paymentMethod,
      // 'full' | 'minimum' (part now, the balance later). Used when trips are paid online.
      paymentOption: bookingData.paymentOption,
      referredBy: bookingData.referredBy,
      communityPostId: bookingData.communityPostId,
    },
    // A retried tap (or a flaky network) returns the same booking instead of a second one.
    bookingData.idempotencyKey
      ? { headers: { 'Idempotency-Key': bookingData.idempotencyKey } }
      : undefined
  );
  return normalizeBooking(response.data);
};

/**
 * What booking would cost and how it can be paid (server: tripPaymentPolicy).
 * Amounts in paise: { full, minimum, options: ['minimum','full'] | ['full'], balanceDueAt, upfrontPercent }
 */
export const quoteTripBooking = async ({ tripId, startDate, travelersCount, occupancy }) =>
  (
    await client.post('/bookings/quote', {
      tripId,
      checkIn: startDate,
      adults: travelersCount,
      occupancy,
    })
  ).data;

/**
 * Pay what's due on a booking: the first payment of a held booking, or
 * (part of) the balance of a confirmed one. Returns { booking, checkout, summary }.
 */
export const payTripBooking = async (bookingId, amountPaise) =>
  (await client.post(`/bookings/${bookingId}/checkout`, amountPaise ? { amountPaise } : {})).data;

/** What cancelling now refunds: { online, refundPaise, refundPercent, feePaise, refundDays }. */
export const getTripCancelQuote = async (bookingId) =>
  (await client.get(`/bookings/${bookingId}/cancel-quote`)).data;

/**
 * Fetches all bookings made by the current authenticated user.
 * @returns {Promise<Array>}
 */
export const getMyBookings = async () => {
  const response = await client.get('/bookings');
  return (response.data || []).map(normalizeBooking);
};

/**
 * One page of my bookings for My Trips (newest first), with ticket fields.
 * @returns {Promise<{ items: Array, nextCursor: string|null }>}
 */
export const getMyBookingsPage = async (before) => {
  const { data } = await client.get('/bookings', {
    params: { limit: 20, ...(before ? { before } : {}) },
  });
  return { items: (data.items || []).map(normalizeBooking), nextCursor: data.nextCursor || null };
};

/** Trips the user saved (♡), from MongoDB. */
export const getWishlist = async () =>
  ((await client.get('/users/wishlist')).data || []).map(normalizeTrip);

/** Saves / un-saves a trip. @returns {Promise<boolean>} saved now? */
export const toggleWishlist = async (tripId) =>
  Boolean((await client.post(`/users/wishlist/${tripId}`)).data?.wishlisted);

/** DEMO ONLY (server refuses in production): ends one of my trips now. */
export const demoCompleteBooking = async (bookingId) =>
  (await client.post(`/bookings/${bookingId}/demo-complete`)).data;

/** Cancel one of my upcoming bookings (server id). Seats go back to the agency. */
/** `expectRefundPaise` (from getTripCancelQuote): the server refuses if the refund changed meanwhile. */
export const cancelMyBooking = async (bookingId, expectRefundPaise) =>
  normalizeBooking(
    (
      await client.patch(
        `/bookings/${bookingId}/cancel`,
        expectRefundPaise === undefined ? undefined : { expectRefundPaise }
      )
    ).data.booking
  );
