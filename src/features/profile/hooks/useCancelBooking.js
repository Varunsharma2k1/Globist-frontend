import { useState } from 'react';
import { Alert } from 'react-native';
import { cancelMyBooking } from '../../../api/trips';
import { useTripLedger } from '../../../hooks/useTripLedger';
import { todayIso } from '../../booking/utils/departures';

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

  const run = async (b) => {
    setBusy(b.ledgerId || b.serverId);
    try {
      if (b.serverId) await cancelMyBooking(b.serverId);
      if (b.ledgerId) cancelTrip(b.ledgerId);
      else setCancelledIds((s) => new Set(s).add(b.serverId));
      Alert.alert(
        'Booking cancelled',
        'The agency has been told. Wallet points you used are back.'
      );
    } catch (e) {
      Alert.alert('Could not cancel', e?.response?.data?.message || 'Check your connection.');
    } finally {
      setBusy(null);
    }
  };

  const cancel = (b) => {
    const policy = b.trip?.cancellationPolicy?.trim();
    Alert.alert(
      'Cancel this booking?',
      `${b.trip?.title || b.trip?.name || 'This trip'} on ${b.startDate}.${
        policy ? `\n\nAgency’s cancellation policy:\n${policy}` : ''
      }`,
      [
        { text: 'Keep booking', style: 'cancel' },
        { text: 'Cancel booking', style: 'destructive', onPress: () => run(b) },
      ]
    );
  };

  return { canCancel, cancel, busy, cancelledIds };
}
