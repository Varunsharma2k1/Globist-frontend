import { useCallback, useEffect, useRef, useState } from 'react';
import { getPoints } from '../../../api/points';

/** The Points screen's data: totals + history, 30 at a time. */
export function usePoints() {
  const [data, setData] = useState(null); // { available, pending, nextUnlock, redeemEnabled }
  const [items, setItems] = useState([]);
  const [cursor, setCursor] = useState(null);
  const [error, setError] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const busy = useRef(false);

  const load = useCallback(async (before) => {
    if (busy.current) return;
    busy.current = true;
    try {
      const page = await getPoints(before);
      setData(page);
      setItems((prev) => (before ? [...prev, ...page.items] : page.items));
      setCursor(page.nextCursor);
      setError(false);
    } catch {
      setError(true);
    } finally {
      busy.current = false;
    }
  }, []);

  useEffect(() => {
    load(null);
  }, [load]);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    await load(null);
    setRefreshing(false);
  }, [load]);

  return {
    data,
    items,
    error,
    refreshing,
    refresh,
    retry: () => load(null),
    loadMore: () => cursor && load(cursor),
  };
}

/** Just the balance (Profile row badge). */
export function usePointsBalance() {
  const [available, setAvailable] = useState(null);
  useEffect(() => {
    let live = true;
    getPoints()
      .then((p) => live && setAvailable(p.available || 0))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, []);
  return available;
}
