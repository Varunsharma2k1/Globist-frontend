import client from './client';

/**
 * Payments (server: modules/payments). The app never hard-codes a gateway
 * or key: it asks the server, so switching online payment on is a server
 * setting (TRIPS_PAY_ONLINE / STAYS_PAY_ONLINE + Razorpay keys), not an app release.
 */

/** { gateway: 'razorpay'|'mock', keyId, trips: { online, holdMinutes }, stays: { online, holdMinutes } } */
export const getPaymentConfig = async () => (await client.get('/payments/config')).data;

/**
 * After the Razorpay sheet succeeds: the server checks the signature, asks
 * Razorpay what really happened, and confirms the booking.
 * `verifying: true` = paid, but the server couldn't reach Razorpay yet: the
 * booking confirms by itself within minutes (webhook).
 */
export const verifyPayment = async ({ orderId, paymentId, signature }) =>
  (await client.post('/payments/verify', { orderId, paymentId, signature })).data;

/** Server has no Razorpay keys (your computer, or staging): stands in for a successful payment. Refused by the real production server. */
export const mockConfirmPayment = async ({ paymentId, bookingId, kind }) =>
  (await client.post('/payments/mock/confirm', { paymentId, bookingId, kind })).data;
