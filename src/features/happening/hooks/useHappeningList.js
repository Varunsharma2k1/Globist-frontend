import { useCallback, useEffect, useRef, useState } from 'react';
import { getHappening } from '../../../api/home';

/**
 * The "Happening now" list across India, paged (GET /happening), optionally
 * one kind only ('event' | 'weather' | 'road'; null = all). Changing the kind
 * starts again from the first page.
 */
export function useHappeningList(kind) {
  const [items, setItems] = useState([]);
  const [cursor, setCursor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const busy = useRef(false); // one request at a time
  // Bumped when the filter changes, so a late answer for the old filter is
  // ignored instead of mixing two lists.
  const generation = useRef(0);

  const load = useCallback(
    async (from) => {
      if (busy.current) return;
      const mine = generation.current;
      busy.current = true;
      try {
        const page = await getHappening(from, kind);
        if (mine !== generation.current) return;
        setItems((previous) => (from ? [...previous, ...page.items] : page.items));
        setCursor(page.nextCursor);
        setFailed(false);
      } catch {
        if (mine === generation.current) setFailed(true);
      } finally {
        if (mine === generation.current) {
          busy.current = false;
          setLoading(false);
        }
      }
    },
    [kind]
  );

  useEffect(() => {
    generation.current += 1;
    busy.current = false;
    setItems([]);
    setCursor(null);
    setFailed(false);
    setLoading(true);
    load(null);
  }, [load]);

  const loadMore = useCallback(() => {
    if (cursor) load(cursor);
  }, [cursor, load]);

  const retry = useCallback(() => {
    setLoading(true);
    load(null);
  }, [load]);

  return { items, loading, failed, loadMore, retry };
}
