import { useCallback, useEffect, useRef, useState } from 'react';
import { getRegionHub, peekRegionHub, isRegionHubFresh } from '../../../api/regionHub';
import { localHub } from '../utils/localHub';

/**
 * Loads a region's hub. Paints from the in-memory copy at once (if any) and
 * refreshes behind it, so back-navigation never shows a skeleton twice.
 * Errors only replace the page when there's nothing to show.
 */
export function useRegionHub(regionKey) {
  const [data, setData] = useState(() => peekRegionHub(regionKey));
  const [loading, setLoading] = useState(!data);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const alive = useRef(true);
  // Set on every mount, not only the first: React remounts on live reload
  // (and in StrictMode), and a flag left at false would ignore every update.
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  const load = useCallback(
    async ({ pull = false } = {}) => {
      if (!regionKey) return;
      if (pull) setRefreshing(true);
      try {
        const next = await getRegionHub(regionKey);
        if (!alive.current) return;
        setData(next);
        setError(null);
      } catch (e) {
        if (!alive.current) return;
        // The server doesn't know this state (older server / no Region row):
        // still open a bare page for it rather than an error screen.
        const fallback = e?.response?.status === 404 ? localHub(regionKey) : null;
        if (fallback) {
          setData((cur) => cur || fallback);
          setError(null);
        } else setError(e);
      } finally {
        if (alive.current) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [regionKey]
  );

  useEffect(() => {
    if (!isRegionHubFresh(regionKey)) load();
    else setLoading(false);
  }, [regionKey, load]);

  // A state opened for the first time: its guide is being fetched on the
  // server. Re-check quietly (every 15 s, for up to 2 min) until it lands.
  const pending = data?.news?.status === 'pending';
  useEffect(() => {
    if (!pending) return undefined;
    let tries = 0;
    const timer = setInterval(() => {
      tries += 1;
      if (tries > 8) clearInterval(timer);
      else load();
    }, 15000);
    return () => clearInterval(timer);
  }, [pending, load]);

  return {
    data,
    loading: loading && !data,
    error: data ? null : error,
    refreshing,
    refresh: () => load({ pull: true }),
    retry: () => {
      setLoading(true);
      setError(null);
      load();
    },
  };
}
