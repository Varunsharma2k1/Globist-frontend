import { useCallback, useState } from 'react';

/**
 * What tapping each part of a My Trips ticket does, plus the two sheets
 * (rating, travellers) it can open.
 */
export function useTicketActions(navigation) {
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
