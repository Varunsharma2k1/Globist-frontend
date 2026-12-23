import { useCallback, useEffect, useRef, useState } from 'react';
import { searchStays } from '../../../api/stays';

const DEBOUNCE_MS = 300;

/**
 * Stays across India for a query and room filter: waits for typing to pause,
 * pages with the server's cursor as you scroll, and drops answers that
 * arrive after the query changed.
 */
export function useStaySearch(query, room) {
  const [items, setItems] = useState(null); // null = first page loading
  const [cursor, setCursor] = useState(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const ask = useRef(0); // the latest request; older answers are ignored

  const first = useCallback(async () => {
    const id = ++ask.current;
    try {
      const r = await searchStays({ q: query.trim(), room: room || undefined });
      if (id !== ask.current) return;
      setItems(r.items);
      setCursor(r.nextCursor);
      setError(null);
    } catch (e) {
      if (id === ask.current) setError(e);
    }
  }, [query, room]);

  useEffect(() => {
    setItems(null);
    const t = setTimeout(first, query ? DEBOUNCE_MS : 0);
    return () => clearTimeout(t);
  }, [first, query]);

  const loadMore = useCallback(async () => {
    if (!cursor || loadingMore) return;
    const id = ask.current;
    setLoadingMore(true);
    try {
      const r = await searchStays({ q: query.trim(), room: room || undefined, cursor });
      if (id !== ask.current) return;
      setItems((prev) => {
        const seen = new Set((prev || []).map((s) => s.id));
        return [...(prev || []), ...r.items.filter((s) => !seen.has(s.id))];
      });
      setCursor(r.nextCursor);
    } catch {
      // keep what's shown; scrolling again retries
    } finally {
      setLoadingMore(false);
    }
  }, [cursor, loadingMore, query, room]);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    await first();
    setRefreshing(false);
  }, [first]);

  return { items, error, loadMore, loadingMore, refresh, refreshing, retry: first };
}
