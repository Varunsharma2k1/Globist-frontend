import { Alert } from 'react-native';
import { verifyPayment, mockConfirmPayment } from '../../api/payments';
import { buildOptions, openRazorpay, CANCELLED, UNAVAILABLE, FAILED } from './gateway/razorpay';

const inr = (paise) => `₹${Math.round(paise / 100).toLocaleString('en-IN')}`;

/** Stand-in for the gateway sheet when the server has no Razorpay keys (your computer, or the staging server for the Test app): a plain confirm. */
const askTestPayment = (checkout) =>
  new Promise((resolve) =>
    Alert.alert(
      'Test payment',
      `No real money moves. Pay ${inr(checkout.amount)} to finish this booking?`,
      [
        { text: 'Not now', style: 'cancel', onPress: () => resolve(false) },
        { text: `Pay ${inr(checkout.amount)}`, onPress: () => resolve(true) },
      ],
      { cancelable: true, onDismiss: () => resolve(false) }
    )
  );

/**
 * Pays for a booking from the server's `checkout` (order, amount, key — all
 * made on the server). Works the same for any booking kind.
 *
 * @param {Object} checkout  booking.checkout from the server
 * @param {{ bookingId: string, kind: 'stay'|'trip' }} ctx
 * @returns {Promise<{ paid: true, booking, confirming?: true } | { paid: false, reason: 'cancelled'|'unavailable'|'failed', message?: string }>}
 *   `confirming`: the money went through but the server is still checking with
 *   Razorpay; the booking confirms by itself shortly.
 *   Never throws: a booking left unpaid stays held until it expires, and can be paid from its screen.
 */
export async function runCheckout(checkout, { bookingId, kind } = {}) {
  if (!checkout?.required) return { paid: true, booking: null };
  try {
    if (checkout.mock) {
      if (!(await askTestPayment(checkout))) return { paid: false, reason: 'cancelled' };
      const { booking } = await mockConfirmPayment({
        paymentId: checkout.paymentId,
        bookingId,
        kind,
      });
      return { paid: true, booking };
    }
    const result = await openRazorpay(buildOptions(checkout));
    const { booking, verifying } = await verifyPayment(result);
    return verifying ? { paid: true, booking, confirming: true } : { paid: true, booking };
  } catch (e) {
    if (e?.code === CANCELLED) return { paid: false, reason: 'cancelled' };
    if (e?.code === UNAVAILABLE) return { paid: false, reason: 'unavailable', message: e.message };
    if (e?.code === FAILED) return { paid: false, reason: 'failed', message: e.message };
    return {
      paid: false,
      reason: 'failed',
      message: e?.response?.data?.message || e?.message || 'Payment didn’t go through.',
    };
  }
}
