import { useCallback, useEffect, useMemo, useState } from 'react';
import * as catalog from '../../../cache/catalog';
import { withNextDeparture } from '../utils/tripSearch';

/**
 * Every live trip, each with its next departure date, for Home's "Book a
 * trip" and the trip search screen.
 *
 * The list is loaded at app start (launch/prepareHome) and kept on the phone
 * (cache/catalog), so it's usually here on the first render and searching
 * needs no network. A fresher copy replaces it when one arrives.
 */
export function useTripCatalog() {
  const [rawTrips, setRawTrips] = useState(() => catalog.peek('trips') || []);
  const [loading, setLoading] = useState(() => !catalog.peek('trips'));
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    setFailed(false);
    try {
      const fresh = await catalog.load('trips');
      setRawTrips(fresh || []);
    } catch {
      // Offline with nothing saved yet: the screen offers a retry.
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    // A background refresh (stale copy replaced) arrives here.
    const unsubscribe = catalog.subscribe((key) => {
      if (key === 'trips') setRawTrips(catalog.peek('trips') || []);
    });
    return unsubscribe;
  }, [load]);

  const retry = useCallback(() => {
    setLoading(true);
    load();
  }, [load]);

  // Worked out once per list, not on every keystroke.
  const trips = useMemo(() => rawTrips.map(withNextDeparture), [rawTrips]);

  return { trips, loading, failed, retry };
}
