import { useCallback, useEffect, useMemo, useState } from 'react';
import { getRegionDirectory, peekRegionDirectory } from '../../../api/regionHub';
import { STATES, LIVE_REGION_KEYS } from '../../../data/indiaStates';

const LIVE = new Set(LIVE_REGION_KEYS);

/** Bundled list first (instant, offline), then live flags and tape counts from the server. */
const merge = (remote) => {
  const byCode = new Map((remote || []).map((s) => [s.code, s]));
  return STATES.map((s) => {
    const r = byCode.get(s.code);
    return { ...s, live: r ? Boolean(r.live) : LIVE.has(s.key), tapes: r?.tapes || 0 };
  });
};

/**
 * Explore's data: every state, split into the live regions and the rest,
 * filtered by the search text (state name, case-insensitive).
 */
export function useRegionDirectory(query) {
  const [remote, setRemote] = useState(peekRegionDirectory);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      setRemote(await getRegionDirectory());
    } catch {
      // Offline or server down: the bundled list still works.
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }, [load]);

  const states = useMemo(() => merge(remote), [remote]);
  const q = query.trim().toLowerCase();
  const matches = useMemo(
    () =>
      q
        ? states.filter((s) => s.name.toLowerCase().includes(q) || s.code.toLowerCase() === q)
        : null,
    [states, q]
  );

  return {
    live: states.filter((s) => s.live),
    rest: states.filter((s) => !s.live),
    matches,
    refreshing,
    refresh,
  };
}
