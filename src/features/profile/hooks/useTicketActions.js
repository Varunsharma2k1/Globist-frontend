import { useCallback, useState } from 'react';
import { Alert } from 'react-native';
import { payTripBooking } from '../../../api/trips';
import { runCheckout } from '../../payments/checkout';

/**
 * Pays what's due on a server booking: the held first payment, or the whole
 * balance of a part-paid trip. The server decides the amount.
 */
async function payOnTicket(t) {
  try {
    const { checkout } = await payTripBooking(t.serverId);
    const out = await runCheckout(checkout, { bookingId: t.serverId, kind: 'trip' });
    if (out.confirming)
      Alert.alert(
        'Payment received',
        'We’re confirming it with the bank. Your ticket updates in a minute.'
      );
    else if (!out.paid && out.reason !== 'cancelled')
      Alert.alert('Payment didn’t go through', out.message || 'Try again.');
  } catch (e) {
    Alert.alert(
      'Can’t pay for this booking',
      e?.response?.data?.message || 'Check your connection.'
    );
  }
}

/**
 * What tapping each part of a My Trips ticket does, plus the two sheets
 * (rating, travellers) it can open. `onChanged` reloads the list after a payment.
 */
export function useTicketActions(navigation, { onChanged } = {}) {
  const [rating, setRating] = useState(null); // RateTripSheet target
  const [groupTicket, setGroupTicket] = useState(null); // GroupSheet ticket

  const open = useCallback(
    (t) => {
      // Co-travellers have no invoice (the price is the booker's): show the trip.
      if (t.companion || !t.invoice) {
        if (t.tripId) navigation.navigate('TripDetail', { tripId: t.tripId, title: t.title });
        return;
      }
      navigation.navigate('Invoice', {
        booking:
          t.kind === 'cancelled'
            ? { ...t.invoice, status: 'refunded', cancelled: true }
            : t.invoice,
      });
    },
    [navigation]
  );
  const rate = useCallback(
    (t) =>
      setRating({
        bookingId: t.serverId,
        tripName: t.title,
        agencyName: t.operator,
        ...(t.rating || {}),
      }),
    []
  );
  const pay = useCallback(
    async (t) => {
      if (!t.serverId) {
        navigation.navigate('TripDetail', { tripId: t.tripId, title: t.title });
        return;
      }
      await payOnTicket(t);
      onChanged?.();
    },
    [navigation, onChanged]
  );
  const postTape = useCallback(
    (t) => navigation.navigate('PostReel', { bookingId: t.ledgerId }),
    [navigation]
  );
  const group = useCallback((t) => setGroupTicket(t), []);

  return {
    open,
    rate,
    pay,
    postTape,
    group,
    rating,
    closeRating: () => setRating(null),
    groupTicket,
    closeGroup: () => setGroupTicket(null),
  };
}
