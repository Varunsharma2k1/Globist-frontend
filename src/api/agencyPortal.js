import client from './client';

/**
 * The signed-in agency's own business tools (/api/agency). The server finds
 * the agency from the login, so no agency id is ever sent from here.
 */

/** { agency | null, stats } — agency is null until the profile is set up. */
export const getMyAgency = async () => (await client.get('/agency/me')).data;
/** Create (first time) or update the business profile. */
export const saveMyAgency = async (fields) => (await client.put('/agency/me', fields)).data;

export const getMyTrips = async () => (await client.get('/agency/trips')).data || [];
export const getMyTrip = async (id) => (await client.get(`/agency/trips/${id}`)).data;
export const createMyTrip = async (fields) => (await client.post('/agency/trips', fields)).data;
export const updateMyTrip = async (id, fields) =>
  (await client.patch(`/agency/trips/${id}`, fields)).data;

/** scope: upcoming | past | cancelled | all */
export const getMyBookings = async (scope = 'upcoming', tripId) =>
  (await client.get('/agency/bookings', { params: { scope, ...(tripId ? { tripId } : {}) } }))
    .data || [];
export const cancelAgencyBooking = async (id) =>
  (await client.patch(`/agency/bookings/${id}/cancel`)).data;
/** WhatsApp bookings: reason = not_my_customer | not_paid | cancelled. */
export const disputeAgencyBooking = async (id, reason) =>
  (await client.post(`/agency/bookings/${id}/dispute`, { reason })).data;
/** Expiring link to the traveller's payment screenshot. */
export const getAgencyPaymentProof = async (id) =>
  (await client.get(`/agency/bookings/${id}/payment-proof`)).data.url;

/** Readable message from an API error. */
export const apiMessage = (e, fallback = 'Something went wrong. Try again.') =>
  e?.response?.data?.message ||
  (e?.message === 'Network Error' ? 'No connection. Try again.' : fallback);

/** Texts a 6-digit code to the business phone. */
export const sendPhoneOtp = async (phone) =>
  (await client.post('/agency/phone/send-otp', { phone })).data;
/** Confirms the code; the profile can then be saved with this phone. */
export const verifyPhoneOtp = async (phone, code) =>
  (await client.post('/agency/phone/verify-otp', { phone, code })).data;

/** Payout account (masked) or null. */
export const getMyPayout = async () => (await client.get('/agency/payout')).data?.payout || null;
/** { pan, accountNumber, ifsc }: checked with the PAN and bank right away. */
export const saveMyPayout = async (fields) =>
  (await client.put('/agency/payout', fields)).data?.payout || null;
