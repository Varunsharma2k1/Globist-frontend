import { useState } from 'react';
import { Alert } from 'react-native';
import { cancelMyBooking, getTripCancelQuote } from '../../../api/trips';
import { useTripLedger } from '../../../hooks/useTripLedger';
import { todayIso } from '../../booking/utils/departures';

const inr = (paise) => `₹${Math.round(paise / 100).toLocaleString('en-IN')}`;

/**
 * Cancelling an upcoming trip from My Trips. Shows the agency's
 * cancellation policy first, cancels on the server (seats go back, the
 * agency is told), then updates the on-device trip list and wallet.
 * Trips that have started can't be cancelled here.
 */
export function useCancelBooking() {
  const { cancelTrip } = useTripLedger();
  const [busy, setBusy] = useState(null); // id being cancelled
  const [cancelledIds, setCancelledIds] = useState(() => new Set()); // server-only bookings

  /** { ledgerId?, serverId?, startDate ('YYYY-MM-DD'), status, trip } from a My Trips row. */
  const canCancel = (b) =>
    b.status === 'confirmed' &&
    Boolean(b.startDate) &&
    String(b.startDate).slice(0, 10) > todayIso() &&
    !cancelledIds.has(b.serverId);

  const run = async (b, quote) => {
    setBusy(b.ledgerId || b.serverId);
    try {
      // With the quoted refund: the server refuses if it changed since (it says so).
      if (b.serverId)
        await cancelMyBooking(b.serverId, quote?.online ? quote.refundPaise : undefined);
      if (b.ledgerId) cancelTrip(b.ledgerId);
      else setCancelledIds((s) => new Set(s).add(b.serverId));
      Alert.alert(
        'Booking cancelled',
        quote?.online
          ? quote.refundPaise > 0
            ? `The agency has been told. ${inr(quote.refundPaise)} is on its way back to you (${quote.refundDays}).`
            : 'The agency has been told. Under the cancellation policy there’s no refund this close to the trip.'
          : 'The agency has been told. Wallet points you used are back.'
      );
    } catch (e) {
      Alert.alert('Could not cancel', e?.response?.data?.message || 'Check your connection.');
    } finally {
      setBusy(null);
    }
  };

  const cancel = async (b) => {
    const policy = b.trip?.cancellationPolicy?.trim();
    // Paid online: what comes back, worked out by the server from the booking's own policy.
    const quote = b.serverId ? await getTripCancelQuote(b.serverId).catch(() => null) : null;
    const refundLine = quote?.online
      ? `\n\nYou’ll get ${inr(quote.refundPaise)} back${quote.feePaise > 0 ? ` (${quote.refundPercent}% refund)` : ''}.`
      : '';
    Alert.alert(
      'Cancel this booking?',
      `${b.trip?.title || b.trip?.name || 'This trip'} on ${b.startDate}.${refundLine}${
        policy ? `\n\nAgency’s cancellation policy:\n${policy}` : ''
      }`,
      [
        { text: 'Keep booking', style: 'cancel' },
        { text: 'Cancel booking', style: 'destructive', onPress: () => run(b, quote) },
      ]
    );
  };

  return { canCancel, cancel, busy, cancelledIds };
}
