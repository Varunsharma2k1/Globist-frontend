import { useCallback, useEffect, useRef, useState } from 'react';
import { getHome } from '../../../api/home';
import { useAuth } from '../../../hooks/useAuth';

/**
 * Home's data (GET /home): map stats, happening, tape of the day, your plan.
 * Refetches when you sign in or out (the plan is per user). `refresh` is for
 * pull-to-refresh; a failed refresh keeps what's on screen.
 */
export function useHome() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const alive = useRef(true);

  const load = useCallback(async () => {
    try {
      const next = await getHome();
      if (!alive.current) return;
      setData(next);
      setError(null);
    } catch (e) {
      if (alive.current) setError(e);
    }
  }, []);

  useEffect(() => {
    alive.current = true;
    setLoading(true);
    load().finally(() => alive.current && setLoading(false));
    return () => {
      alive.current = false;
    };
  }, [load, user?._id]);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    await load();
    if (alive.current) setRefreshing(false);
  }, [load]);

  const retry = useCallback(() => {
    setLoading(true);
    load().finally(() => alive.current && setLoading(false));
  }, [load]);

  return { data, loading, error, refreshing, refresh, retry };
}
