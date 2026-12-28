import client from './client';

/**
 * Payments (server: modules/payments). The app never hard-codes a gateway
 * or key: it asks the server, so switching online payment on is a server
 * setting (STAYS_PAY_ONLINE + Razorpay keys), not an app release.
 */

let configCache = null;
/**
 * What the server takes: { bookingMode: 'whatsapp'|'razorpay', gateway, stays }.
 * Cached for the session (it only changes with a server setting).
 */
export const getPaymentsConfig = async () => {
  if (!configCache) {
    configCache = client
      .get('/payments/config')
      .then((r) => r.data || {})
      .catch((e) => {
        configCache = null; // try again next time
        throw e;
      });
  }
  return configCache;
};

/** After the Razorpay sheet succeeds: the server checks the signature and confirms the booking. */
export const verifyPayment = async ({ orderId, paymentId, signature }) =>
  (await client.post('/payments/verify', { orderId, paymentId, signature })).data;

/** Dev only (server has no Razorpay keys): stands in for a successful payment. */
export const mockConfirmPayment = async ({ bookingId, kind }) =>
  (await client.post('/payments/mock/confirm', { bookingId, kind })).data;
