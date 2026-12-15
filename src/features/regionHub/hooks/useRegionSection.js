import { useCallback, useEffect, useRef, useState } from 'react';
import { getRegionSection } from '../../../api/regionHub';

/**
 * Paged "See all" list. Tapes follow the server's cursor, other sections an
 * offset; either way `loadMore` is safe to call repeatedly (one request at a
 * time, stops at the end).
 */
export function useRegionSection(regionKey, section) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const next = useRef(undefined); // undefined = first page, null = no more
  const busy = useRef(false);
  const alive = useRef(true);
  // Set on every mount, not only the first: React remounts on live reload
  // (and in StrictMode), and a flag left at false would ignore every update.
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  const fetchPage = useCallback(
    async (reset) => {
      if (busy.current || (!reset && next.current === null)) return;
      busy.current = true;
      try {
        const cursor = reset ? undefined : next.current;
        const page = await getRegionSection(regionKey, section, {
          ...(section === 'tapes' ? { before: cursor } : { offset: cursor }),
          limit: section === 'tapes' ? 18 : 20,
        });
        if (!alive.current) return;
        next.current = (section === 'tapes' ? page.nextCursor : page.nextOffset) ?? null;
        setItems((prev) => {
          const merged = reset ? page.items : [...prev, ...page.items];
          const seen = new Set();
          return merged.filter((x) => {
            const id = String(x._id || x.key || x.slug);
            if (seen.has(id)) return false;
            seen.add(id);
            return true;
          });
        });
        setError(null);
      } catch (e) {
        if (alive.current) setError(e);
      } finally {
        busy.current = false;
        if (alive.current) setLoading(false);
      }
    },
    [regionKey, section]
  );

  useEffect(() => {
    next.current = undefined;
    fetchPage(true);
  }, [fetchPage]);

  return {
    items,
    loading,
    error,
    loadMore: () => fetchPage(false),
    retry: () => {
      setLoading(true);
      fetchPage(true);
    },
  };
}
