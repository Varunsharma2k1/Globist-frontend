import { useMemo, useState } from 'react';
import { createBooking } from '../../../api';
import { useTripPayment, apiError } from './useTripPayment';
import { useAuth } from '../../../hooks/useAuth';
import { useTripLedger } from '../../../hooks/useTripLedger';
import { defaultOccupancy, priceForOccupancy } from '../../../data/occupancy';
import {
  departureDates,
  departureInterval,
  durationDays,
  toLocalDay,
  tripEndDate,
} from '../utils/departures';

const MIN_TRAVELERS = 1;
const MAX_TRAVELERS = 8;
// How long the simulated payment "processes" before succeeding.
const PAYMENT_DELAY_MS = 1200;
/**
 * Owns the booking checkout form's state, derived pricing, and submission.
 *
 * Paid online (the server's /payments/config says trips.online): the server
 * quotes what's due (in full, or a minimum now and the balance later), the
 * booking holds the seats, Razorpay Checkout takes the money, and only a
 * server-confirmed payment makes it "booked". If the traveller backs out of
 * the payment, the seats stay held until the hold ends and "Pay" tries again.
 *
 * Not paid online (today's default): "Book now" shows a short processing state,
 * then the booking is created on the server (real trips) and saved to the
 * on-device ledger (so it appears in My Trips) and treated as paid. If the
 * server refuses a real trip's booking, the user sees why — no fake
 * "confirmed". The trip completes the day after it ends, which is when a
 * tagged tape (and its reward) unlocks. Travellers can put their wallet balance
 * (1 point = ₹1) towards the total; only the rest is "paid".
 *
 * @param {Object} trip - the trip being booked (from route params)
 * @param {Object} [referral] - who sent them, from route params: a reel
 *   (buildReferral in features/reels/utils) or a community "Join my trip"
 *   post ({ referredBy, creatorHandle, communityPostId }); absent for direct bookings
 * @param {string} [initialOccupancy] - room sharing picked on the trip page
 * @param {string} [initialDate] - 'YYYY-MM-DD' batch tapped on the trip page
 */
export function useBookingForm(trip, referral, initialOccupancy, initialDate) {
  const { user } = useAuth();
  const { bookTrip, wallet } = useTripLedger();

  const departures = useMemo(() => departureDates(trip), [trip]);
  const [travelers, setTravelers] = useState(1);
  const [occupancy, setOccupancy] = useState(initialOccupancy || defaultOccupancy(trip));
  const [date, setDate] = useState(
    (initialDate && departures.includes(initialDate) ? initialDate : departures[0]) || null
  );
  const [phone, setPhone] = useState(user?.phone || '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [confirmedBooking, setConfirmedBooking] = useState(null);
  const [useWallet, setUseWallet] = useState(false);

  // Paid online: the server's terms and the Razorpay checkout (useTripPayment).
  const pay = useTripPayment(trip, { date, travelers, occupancy });
  const { payOnline, serverTrip } = pay; // serverTrip: from our server (demo packages are app-only)

  const pricePerPerson = priceForOccupancy(trip, occupancy) || 18000;
  const subtotal = pricePerPerson * travelers;
  // TripTape's fee, as the server charges it (sent with the trip; 0% at launch).
  const feePercent = Number(trip?.platformFeePercent) || 0;
  const serviceFee = Math.round((subtotal * feePercent) / 100);
  const gstPercent = trip?.gstPercent || 0; // set by the agency, charged on the trip price
  const gst = Math.round((subtotal * gstPercent) / 100);
  const totalPrice = subtotal + gst + serviceFee;
  const walletBalance = Math.max(0, wallet.balance);
  // Paid online, the server's numbers are what's charged (the on-device wallet isn't used).
  const walletUsed = useWallet && !payOnline ? Math.min(walletBalance, totalPrice) : 0;
  const amountToPay = pay.dueNowPaise !== null ? pay.dueNowPaise / 100 : totalPrice - walletUsed;
  const endDate = date ? tripEndDate(trip, date) : null;

  const adjustTravelers = (delta) => {
    setTravelers((prev) => Math.min(MAX_TRAVELERS, Math.max(MIN_TRAVELERS, prev + delta)));
  };

  const pickDate = (iso) => {
    setDate(iso);
    setError(null);
  };

  /** Adds a server-confirmed booking to My Trips and shows the confirmation. */
  const finish = (backendBooking, { walletPart = 0 } = {}) => {
    const booking = bookTrip({
      user,
      trip,
      startDate: date,
      endDate,
      travelersCount: travelers,
      occupancy: occupancy || null,
      pricePerPerson,
      // The server's numbers are what's charged; local ones only for device-only trips.
      subtotal,
      serviceFee: backendBooking?.platformFee ?? serviceFee,
      gst: backendBooking?.taxAmount ?? gst,
      totalPrice: backendBooking?.totalPrice ?? backendBooking?.totalAmount ?? totalPrice,
      walletUsed: Math.min(walletPart, backendBooking?.totalPrice ?? totalPrice),
      phone,
      referral: referral
        ? {
            referredBy: referral.referredBy,
            creatorHandle: referral.creatorHandle,
            reelId: referral.reelId,
          }
        : null,
      backendId: backendBooking?._id || null,
      // Which business partner this booking belongs to (its partner ID).
      agencyCode: backendBooking?.agencyCode || null,
      // Rupee amounts from the server (the rates never reach the app).
      rewards: backendBooking?.rewards || null,
    });
    setConfirmedBooking(booking);
  };

  const handleConfirmBooking = async () => {
    if (!date) {
      setError('Pick a departure date from the calendar.');
      return;
    }
    setError(null);
    setLoading(true);
    if (payOnline) {
      try {
        const out = await pay.bookAndPay({ referral });
        if (out.booking) finish(out.booking);
        else setError(out.message);
      } finally {
        setLoading(false);
      }
      return;
    }
    try {
      // Mirror to the backend when it can take it (backend trips, real
      // sessions); the on-device ledger stays the source of truth for now.
      let serverError = null;
      const [backendBooking] = await Promise.all([
        serverTrip
          ? createBooking({
              tripId: trip._id,
              travelersCount: travelers,
              occupancy: occupancy || undefined,
              startDate: date,
              paymentMethod: 'upi',
              referredBy: referral?.referredBy,
              // From a community "Join my trip" post: the server checks it
              // matches this trip and date, then counts the join.
              communityPostId: referral?.communityPostId,
            }).catch((err) => {
              serverError = err;
              return null;
            })
          : Promise.resolve(null),
        new Promise((resolve) => setTimeout(resolve, PAYMENT_DELAY_MS)),
      ]);
      if (serverTrip && !backendBooking) {
        setError(apiError(serverError, 'Booking failed. Please try again.'));
        return;
      }
      finish(backendBooking, { walletPart: walletUsed });
    } finally {
      setLoading(false);
    }
  };

  return {
    departures,
    // Agency batches aren't evenly spaced, and each has its own end date.
    intervalDays: trip?.departures?.length ? null : departureInterval(trip),
    tripDays:
      date && endDate
        ? Math.round((toLocalDay(endDate) - toLocalDay(date)) / 86400000) + 1
        : durationDays(trip),
    travelers,
    adjustTravelers,
    occupancy,
    setOccupancy,
    date,
    setDate: pickDate,
    endDate,
    phone,
    setPhone,
    loading,
    error,
    confirmedBooking,
    pricePerPerson,
    subtotal,
    serviceFee,
    gst,
    gstPercent,
    feePercent,
    totalPrice,
    walletBalance,
    useWallet,
    setUseWallet,
    walletUsed,
    amountToPay,
    // Online payment
    payOnline,
    terms: pay.terms,
    canPayPart: pay.canPayPart,
    payOption: pay.payOption,
    setPayOption: pay.setPayOption,
    held: pay.held,
    handleConfirmBooking,
    minTravelers: MIN_TRAVELERS,
    maxTravelers: MAX_TRAVELERS,
  };
}

export default useBookingForm;
