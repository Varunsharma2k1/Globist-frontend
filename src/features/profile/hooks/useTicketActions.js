import { useCallback, useState } from 'react';
import { Alert } from 'react-native';
import { getBookingWhatsapp } from '../../../api/trips';
import { openWhatsapp } from '../../booking/utils/whatsapp';
import { checkInNow } from '../../booking/checkIn';

/**
 * What tapping each part of a My Trips ticket does, plus the two sheets
 * (rating, travellers) it can open.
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
    (t) => navigation.navigate('TripDetail', { tripId: t.tripId, title: t.title }),
    [navigation]
  );
  const postTape = useCallback(
    (t) =>
      navigation.navigate(
        'PostReel',
        t.ledgerId
          ? { bookingId: t.ledgerId }
          : // A server booking (booker or companion): the server checks the slot.
            { serverBooking: { _id: t.serverId, title: t.title, agencyName: t.operator, location: t.state } }
      ),
    [navigation]
  );
  const group = useCallback((t) => setGroupTicket(t), []);
  // WhatsApp bookings: reopen the chat (fresh link from the server), or say "I've paid".
  const [paying, setPaying] = useState(null);
  const whatsapp = useCallback(async (t) => {
    try {
      openWhatsapp(await getBookingWhatsapp(t.serverId));
    } catch (e) {
      Alert.alert('WhatsApp', e?.response?.data?.message || 'Could not open the chat. Try again.');
    }
  }, []);
  const [checkingIn, setCheckingIn] = useState(null);
  const checkIn = useCallback(
    async (t) => {
      if (checkingIn) return;
      setCheckingIn(t.serverId);
      try {
        const { passed } = await checkInNow(t.serverId);
        Alert.alert(
          passed ? 'Checked in ✓' : 'Not quite there yet',
          passed
            ? 'Have a great trip! Post a tape after it to earn points.'
            : `You don’t seem to be near ${t.title} yet. Try again once you’re there.`
        );
        onChanged?.();
      } catch (e) {
        Alert.alert('Check in', e.message);
      } finally {
        setCheckingIn(null);
      }
    },
    [checkingIn, onChanged]
  );
  const paid = useCallback(
    (t) => setPaying({ bookingId: t.serverId, agencyName: t.agencyName, code: t.code }),
    []
  );

  return {
    open,
    rate,
    pay,
    postTape,
    group,
    whatsapp,
    paid,
    checkIn,
    paying,
    closePaying: () => setPaying(null),
    rating,
    closeRating: () => setRating(null),
    groupTicket,
    closeGroup: () => setGroupTicket(null),
  };
}
