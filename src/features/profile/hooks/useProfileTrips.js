import { useState, useEffect, useMemo } from 'react';
import { getMyBookings } from '../../../api';
import { getWishlist } from '../../../api/trips';
import { useAuth } from '../../../hooks/useAuth';
import { useTripLedger } from '../../../hooks/useTripLedger';
import { buildTravelerBooking, otherBackendBookings } from '../utils/travelerBookings';

/**
 * Trips behind the profile's "Trips" (kind: 'booked') and "Saved" (kind:
 * 'saved') tabs — real data only:
 * - booked: trips booked in the app (on-device ledger, newest first, each
 *   carrying its `ledgerBooking` for the trip-status / tape actions) plus any
 *   other server bookings;
 * - saved: the user's ♡ wishlist from the server.
 */
// Last server result per user + kind, kept for the app session so revisits
// render instantly (stale-while-revalidate); a background fetch refreshes it.
const cache = new Map();

export function useProfileTrips(kind) {
  const { user } = useAuth();
  const { myBookings } = useTripLedger();
  const cacheKey = `${user?._id || 'guest'}:${kind}`;
  const cached = cache.get(cacheKey);
  const [saved, setSaved] = useState(kind === 'saved' ? cached || [] : []);
  const [bookings, setBookings] = useState(kind === 'saved' ? [] : cached || []);
  // Spinner only on the very first load; booked trips from the on-device
  // ledger are already available, so they never need one.
  const [loading, setLoading] = useState(!cached && !(kind === 'booked' && myBookings.length));

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        if (kind === 'saved') {
          const list = await getWishlist();
          cache.set(cacheKey, list);
          if (active) setSaved(list);
        } else {
          const list = await getMyBookings().catch(() => null);
          if (list) cache.set(cacheKey, list);
          if (active && list) setBookings(list);
        }
      } catch (error) {
        console.warn('[useProfileTrips] Failed to load trips:', error?.message);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [kind, cacheKey]);

  // Saved: plain trips. Booked: each trip with its invoice details.
  const trips = useMemo(() => {
    if (kind === 'saved') return saved;
    const backend = otherBackendBookings(bookings, myBookings);
    return [
      ...myBookings.map((booking, index) => ({
        ...buildTravelerBooking({ user, booking, index }),
        ledgerBooking: booking,
      })),
      ...backend.map((booking, index) => buildTravelerBooking({ user, booking, index })),
    ];
  }, [bookings, myBookings, saved, user, kind]);

  return { trips, loading };
}
