/**
 * Razorpay Checkout, the one place the app talks to the gateway's SDK.
 *
 * The SDK (react-native-razorpay) is native code, so it only works in a
 * development or store build made after it was installed, never in Expo Go
 * or an older build. Its native part is checked first: without it, paying
 * says "update the app" and the booking stays held.
 *
 * To turn it on:
 *   1. Make a new build (EAS): the package is installed, the native part
 *      only arrives with a build. (OTA updates don't reach older builds:
 *      runtimeVersion is the native fingerprint.)
 *   2. Server: RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET / RAZORPAY_WEBHOOK_SECRET,
 *      then TRIPS_PAY_ONLINE=true and/or STAYS_PAY_ONLINE=true.
 * Nothing else in the app changes: the amount, order id and public key all
 * come from the server (`checkout`). The secret key never reaches the app.
 */
import { NativeModules, TurboModuleRegistry } from 'react-native';

export const CANCELLED = 'PAYMENT_CANCELLED';
export const UNAVAILABLE = 'PAYMENT_UNAVAILABLE';
export const FAILED = 'PAYMENT_FAILED';

// The Razorpay SDK's code for "the traveller closed the payment sheet".
const SHEET_CLOSED = 2;

/** Checkout options from the server's `checkout` (amount in paise, order made on the server). */
export const buildOptions = (checkout) => ({
  key: checkout.keyId,
  order_id: checkout.orderId,
  amount: checkout.amount,
  currency: checkout.currency,
  name: checkout.name,
  description: checkout.description,
  prefill: checkout.prefill,
  // Links the gateway payment back to our payment record, even if the order id is lost.
  notes: checkout.notes,
  // Seconds until the hold ends: the sheet closes itself instead of taking money for an expired hold.
  ...(checkout.timeout ? { timeout: checkout.timeout } : {}),
  theme: { color: '#111111' },
});

/** True when this build has the SDK's native module (new architecture, or the old bridge). */
function hasNativeCheckout() {
  try {
    return Boolean(
      TurboModuleRegistry.get('RNRazorpayCheckout') || NativeModules.RNRazorpayCheckout
    );
  } catch {
    return false;
  }
}

/** The SDK if this build has it, else null. Loaded on first use, never at app start. */
function loadSdk() {
  if (!hasNativeCheckout()) return null;
  try {
    // eslint-disable-next-line global-require
    const mod = require('react-native-razorpay');
    const sdk = mod?.default || mod;
    return sdk?.open ? sdk : null;
  } catch {
    return null;
  }
}

const fail = (code, message) => Object.assign(new Error(message), { code });

/**
 * Opens the gateway sheet. Resolves { paymentId, orderId, signature } (the
 * server still checks all of it); rejects with code CANCELLED, UNAVAILABLE or FAILED.
 */
export async function openRazorpay(options) {
  const sdk = loadSdk();
  if (!sdk) throw fail(UNAVAILABLE, 'Online payment needs the latest version of the app.');
  try {
    const r = await sdk.open(options);
    return {
      paymentId: r.razorpay_payment_id,
      orderId: r.razorpay_order_id,
      signature: r.razorpay_signature,
    };
  } catch (e) {
    const closed = e?.code === SHEET_CLOSED || /cancel/i.test(String(e?.description || ''));
    if (closed) throw fail(CANCELLED, 'Payment cancelled');
    let message = 'Payment didn’t go through.';
    try {
      message = JSON.parse(e?.description)?.error?.description || message;
    } catch {
      if (typeof e?.description === 'string' && e.description) message = e.description;
    }
    throw fail(FAILED, message);
  }
}
