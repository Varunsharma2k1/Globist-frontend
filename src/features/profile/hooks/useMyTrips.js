import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getMyBookingsPage } from '../../../api/trips';
import { getSharedPasses } from '../../../api/passes';
import { useAuth } from '../../../hooks/useAuth';
import { useTripLedger } from '../../../hooks/useTripLedger';
import { useMyRatings } from '../../ratings/hooks/useMyRatings';
import { buildTravelerBooking } from '../utils/travelerBookings';
import { toTicket, sortTickets } from '../utils/ticketModel';

/**
 * My Trips as boarding-pass tickets: bookings made in the app (on-device
 * ledger, which knows trip status and tapes) merged with the server's,
 * loaded 20 at a time. Returns sorted tickets plus paging/refresh state.
 */
export function useMyTrips({ cancelledIds } = {}) {
  const { user } = useAuth();
  const { myBookings } = useTripLedger();
  const { ratings, remember } = useMyRatings();
  const [server, setServer] = useState([]);
  const [shared, setShared] = useState([]); // passes others shared with me
  const [cursor, setCursor] = useState(null);
  const [done, setDone] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(false);
  const busy = useRef(false);

  const load = useCallback(async (before) => {
    if (busy.current) return;
    busy.current = true;
    try {
      const [page, passes] = await Promise.all([
        getMyBookingsPage(before),
        // Shared passes are few: the first page is refreshed with the list.
        before ? null : getSharedPasses().catch(() => null),
      ]);
      if (passes) setShared(passes.items);
      setServer((prev) => (before ? [...prev, ...page.items] : page.items));
      setCursor(page.nextCursor);
      setDone(!page.nextCursor);
      setError(false);
    } catch {
      setError(true);
    } finally {
      busy.current = false;
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load(null);
  }, [load, user?._id]);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    await load(null);
    setRefreshing(false);
  }, [load]);
  const loadMore = useCallback(() => {
    if (!done && cursor) load(cursor);
  }, [done, cursor, load]);

  const tickets = useMemo(() => {
    const byId = new Map(server.map((b) => [String(b._id), b]));
    const mirrored = new Set();
    const rows = myBookings.map((lb, index) => {
      if (lb.backendId) mirrored.add(String(lb.backendId));
      return {
        ledger: lb,
        server: lb.backendId ? byId.get(String(lb.backendId)) : undefined,
        invoice: { ...buildTravelerBooking({ user, booking: lb, index }), ledgerBooking: lb },
      };
    });
    server
      .filter((b) => b.trip && !mirrored.has(String(b._id)))
      .forEach((b, index) =>
        rows.push({ server: b, invoice: buildTravelerBooking({ user, booking: b, index }) })
      );
    shared.filter((b) => b.trip).forEach((b) => rows.push({ server: b }));
    const now = new Date();
    const me = user ? { _id: user._id, name: user.name, avatar: user.avatar } : null;
    return sortTickets(rows.map((r) => toTicket(r, { ratings, cancelledIds, now, me })));
  }, [server, shared, myBookings, user, ratings, cancelledIds]);

  return {
    tickets,
    loading: loading && !myBookings.length,
    refreshing,
    error: error && !tickets.length,
    loadingMore: Boolean(cursor) && !done && busy.current,
    hasMore: !done,
    refresh,
    loadMore,
    retry: () => load(null),
    rememberRating: remember,
  };
}

export default useMyTrips;
