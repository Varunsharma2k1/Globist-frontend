import { useMemo, useState } from 'react';
import { createBooking } from '../../../api';
import { useAuth } from '../../../hooks/useAuth';
import { useTripLedger } from '../../../hooks/useTripLedger';
import { defaultOccupancy, priceForOccupancy } from '../../../data/occupancy';
import { useBookingMode } from './useBookingMode';
import { openWhatsapp } from '../utils/whatsapp';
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
// Trips from our server have Mongo ids; app-only demo packages use "local-…".
const isServerTrip = (t) => /^[a-f0-9]{24}$/.test(String(t?._id || ''));

/**
 * Owns the booking checkout form's state, derived pricing, and submission.
 *
 * Payment is skipped for now: "Book now" shows a short processing state,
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
  const mode = useBookingMode();
  const whatsapp = mode === 'whatsapp';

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
  const [request, setRequest] = useState(null); // WhatsApp mode: { booking, whatsappUrl }
  const [useWallet, setUseWallet] = useState(false);

  const pricePerPerson = priceForOccupancy(trip, occupancy) || 18000;
  const subtotal = pricePerPerson * travelers;
  // TripTape's fee, as the server charges it (sent with the trip; 0% at launch).
  // WhatsApp mode: the money goes straight to the agency, so no TripTape fee and no points.
  const feePercent = whatsapp ? 0 : Number(trip?.platformFeePercent) || 0;
  const serviceFee = Math.round((subtotal * feePercent) / 100);
  const gstPercent = trip?.gstPercent || 0; // set by the agency, charged on the trip price
  const gst = Math.round((subtotal * gstPercent) / 100);
  const totalPrice = subtotal + gst + serviceFee;
  const walletBalance = Math.max(0, wallet.balance);
  const walletUsed = useWallet && !whatsapp ? Math.min(walletBalance, totalPrice) : 0;
  const amountToPay = totalPrice - walletUsed;
  const endDate = date ? tripEndDate(trip, date) : null;

  const adjustTravelers = (delta) => {
    setTravelers((prev) => Math.min(MAX_TRAVELERS, Math.max(MIN_TRAVELERS, prev + delta)));
  };

  const pickDate = (iso) => {
    setDate(iso);
    setError(null);
  };

  const handleConfirmBooking = async () => {
    if (!date) {
      setError('Pick a departure date from the calendar.');
      return;
    }
    setError(null);
    setLoading(true);
    if (whatsapp && isServerTrip(trip)) {
      await sendRequest();
      return;
    }
    try {
      // Mirror to the backend when it can take it (backend trips, real
      // sessions); the on-device ledger stays the source of truth for now.
      const serverTrip = isServerTrip(trip);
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
            })
              .then((out) => out.booking)
              .catch((err) => {
                serverError = err;
                return null;
              })
          : Promise.resolve(null),
        new Promise((resolve) => setTimeout(resolve, PAYMENT_DELAY_MS)),
      ]);
      if (serverTrip && !backendBooking) {
        setError(
          serverError?.response?.data?.message ||
            (serverError?.response
              ? 'Booking failed. Please try again.'
              : 'Could not reach TripTape. Check your connection.')
        );
        return;
      }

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
        totalPrice: backendBooking?.totalPrice ?? totalPrice,
        walletUsed: Math.min(walletUsed, backendBooking?.totalPrice ?? totalPrice),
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
    } finally {
      setLoading(false);
    }
  };

  // WhatsApp mode: hold the seats, then open the chat with the agency.
  async function sendRequest() {
    try {
      const out = await createBooking({
        tripId: trip._id,
        travelersCount: travelers,
        occupancy: occupancy || undefined,
        startDate: date,
        referredBy: referral?.referredBy,
        sourceReel: referral?.reelId,
        communityPostId: referral?.communityPostId,
      });
      setRequest(out);
      if (out.whatsappUrl && out.booking?.status === 'requested') openWhatsapp(out.whatsappUrl);
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          (err?.response
            ? 'Booking failed. Please try again.'
            : 'Could not reach TripTape. Check your connection.')
      );
    } finally {
      setLoading(false);
    }
  }

  return {
    whatsapp,
    request,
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
    handleConfirmBooking,
    minTravelers: MIN_TRAVELERS,
    maxTravelers: MAX_TRAVELERS,
  };
}

export default useBookingForm;
