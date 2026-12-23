/**
 * Razorpay Checkout, the one place the app talks to the gateway's SDK.
 *
 * Not installed yet (it needs a native build, so it can't run in Expo Go).
 * To go live:
 *   1. npx expo install react-native-razorpay  (then build the app; add its config plugin if needed)
 *   2. In openRazorpay below, replace the throw with:
 *        const RazorpayCheckout = require('react-native-razorpay').default;
 *        const r = await RazorpayCheckout.open(options);
 *        return { paymentId: r.razorpay_payment_id, orderId: r.razorpay_order_id, signature: r.razorpay_signature };
 *      (a user closing the sheet rejects with code 0 / 2: map that to CANCELLED, as below)
 *   3. Server: set RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET, RAZORPAY_WEBHOOK_SECRET and STAYS_PAY_ONLINE=true.
 * Nothing else in the app changes: amounts, order id and key come from the server (`checkout`).
 */

export const CANCELLED = 'PAYMENT_CANCELLED';
export const UNAVAILABLE = 'PAYMENT_UNAVAILABLE';

/** Checkout options from the server's `checkout` (amount in paise, order made on the server). */
export const buildOptions = (checkout, theme) => ({
  key: checkout.keyId,
  order_id: checkout.orderId,
  amount: checkout.amount,
  currency: checkout.currency,
  name: checkout.name,
  description: checkout.description,
  prefill: checkout.prefill,
  theme: { color: theme?.accent || '#3B2E4F' },
});

/** Opens the gateway sheet. Resolves { paymentId, orderId, signature }; rejects with code CANCELLED or UNAVAILABLE. */
// eslint-disable-next-line no-unused-vars
export async function openRazorpay(options) {
  const err = new Error('Online payment needs the latest version of the app.');
  err.code = UNAVAILABLE;
  throw err;
}
