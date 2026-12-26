import { useEffect, useRef, useState } from 'react';
import { createBooking, quoteTripBooking, payTripBooking } from '../../../api';
import { getPaymentConfig } from '../../../api/payments';
import { runCheckout } from '../../payments/checkout';

// Trips from our server have Mongo ids; app-only demo packages use "local-…".
const isServerTrip = (t) => /^[a-f0-9]{24}$/.test(String(t?._id || ''));
// One key per booking attempt: a repeated tap returns the same booking from the server.
const newAttemptKey = () =>
  `trip-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
const clock = (iso) =>
  iso ? new Date(iso).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) : '';

export const apiError = (err, fallback) =>
  err?.response?.data?.message ||
  (err?.response ? fallback : 'Could not reach TripTape. Check your connection.');

/**
 * Paying for a trip booking online (when the server's /payments/config says
 * trips.online). The server decides every amount:
 *   - `terms` is its quote for the picked date / group: pay in `full`, or a
 *     `minimum` now and the balance by `balanceDueAt` (when `canPayPart`)
 *   - bookAndPay holds the seats (once per attempt, with an Idempotency-Key),
 *     opens Razorpay Checkout, and returns the booking once the server has
 *     confirmed the payment. If the traveller backs out, the seats stay held
 *     (`held`) and calling it again pays the same booking.
 *
 * @param {Object} trip
 * @param {{ date: string|null, travelers: number, occupancy?: string }} form
 */
export function useTripPayment(trip, { date, travelers, occupancy }) {
  const serverTrip = isServerTrip(trip);
  const [config, setConfig] = useState(null);
  const [terms, setTerms] = useState(null);
  const [payOption, setPayOption] = useState('full');
  const [held, setHeld] = useState(null);
  const attemptKey = useRef(null);
  const payOnline = serverTrip && Boolean(config?.trips?.online);

  useEffect(() => {
    if (!serverTrip) return undefined;
    let live = true;
    getPaymentConfig()
      .then((c) => live && setConfig(c))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [serverTrip]);

  useEffect(() => {
    if (!payOnline || !date) {
      setTerms(null);
      return undefined;
    }
    let live = true;
    quoteTripBooking({
      tripId: trip._id,
      startDate: date,
      travelersCount: travelers,
      occupancy: occupancy || undefined,
    })
      .then((q) => live && setTerms(q))
      .catch(() => live && setTerms(null));
    return () => {
      live = false;
    };
  }, [payOnline, trip?._id, date, travelers, occupancy]);

  const canPayPart = Boolean(terms?.options?.includes('minimum'));
  useEffect(() => {
    if (!canPayPart) setPayOption('full');
  }, [canPayPart]);
  // A changed date, group or option is a new booking attempt.
  useEffect(() => {
    attemptKey.current = null;
  }, [date, travelers, occupancy, payOption]);

  const dueNowPaise = terms
    ? payOption === 'minimum' && canPayPart
      ? terms.minimum
      : terms.full
    : null;

  /** Hold (or reuse the hold), then pay. Resolves { booking } when confirmed, else { message }. */
  const bookAndPay = async ({ referral } = {}) => {
    let booking = held;
    let checkout = null;
    try {
      if (booking) {
        checkout = (await payTripBooking(booking._id)).checkout; // "Pay" again: the same order
      } else {
        attemptKey.current = attemptKey.current || newAttemptKey();
        booking = await createBooking({
          tripId: trip._id,
          travelersCount: travelers,
          occupancy: occupancy || undefined,
          startDate: date,
          paymentMethod: 'upi',
          paymentOption: payOption,
          idempotencyKey: attemptKey.current,
          referredBy: referral?.referredBy,
          // From a community "Join my trip" post: the server checks it matches this trip and date.
          communityPostId: referral?.communityPostId,
        });
        checkout = booking.checkout || null;
        // The gateway was briefly down while booking: the seats are held, so ask again.
        if (booking.status === 'pending' && !checkout)
          checkout = (await payTripBooking(booking._id)).checkout;
      }
    } catch (err) {
      const code = err?.response?.data?.code;
      if (code === 'HOLD_EXPIRED' || code === 'NOT_AWAITING_PAYMENT') {
        setHeld(null);
        attemptKey.current = null;
      }
      return { message: apiError(err, 'Booking failed. Please try again.') };
    }
    if (booking.status !== 'pending') return { booking }; // nothing to pay online
    const out = await runCheckout(checkout, { bookingId: booking._id, kind: 'trip' });
    if (!out.paid) {
      setHeld(booking);
      const until = booking.holdExpiresAt ? ` until ${clock(booking.holdExpiresAt)}` : '';
      return {
        message:
          out.reason === 'cancelled'
            ? `Not paid yet. Your seats are held${until}. Tap Pay to finish.`
            : `${out.message || 'Payment didn’t go through.'} Your seats are held${until}. Tap Pay to try again.`,
      };
    }
    setHeld(null);
    attemptKey.current = null;
    return { booking };
  };

  return {
    serverTrip,
    payOnline,
    terms,
    canPayPart,
    payOption,
    setPayOption,
    dueNowPaise,
    held: Boolean(held),
    bookAndPay,
  };
}

export default useTripPayment;
