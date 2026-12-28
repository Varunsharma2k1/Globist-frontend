import { useCallback, useEffect, useRef, useState } from 'react';
import { getPlan, votePlanItem } from '../../../api/plans';
import { useChat } from '../../../hooks/useChat';

/**
 * One plan, live. Opens the plan's socket room; any `plan:updated` hint
 * triggers a (debounced) refetch, so votes and new trips from friends show
 * up within a moment. Votes are optimistic and roll back on failure.
 */
export function usePlan(planId) {
  const { watchPlan, subscribe, userId } = useChat();
  const [plan, setPlan] = useState(null);
  const [error, setError] = useState(null);
  const [gone, setGone] = useState(false);
  const timer = useRef(null);
  const alive = useRef(true);
  // Set on every mount, not only the first: React remounts on live reload
  // (and in StrictMode), and a flag left at false would ignore every update.
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      clearTimeout(timer.current);
    };
  }, []);

  const load = useCallback(async () => {
    try {
      const p = await getPlan(planId);
      if (alive.current) {
        setPlan(p);
        setError(null);
      }
    } catch (e) {
      if (!alive.current) return;
      if (e?.response?.status === 404)
        setGone(true); // removed, archived or never a member
      else setError(e);
    }
  }, [planId]);

  useEffect(() => {
    load();
    const unwatch = watchPlan(planId);
    const unsub = subscribe((evt) => {
      if (evt.type === 'reconnect' || (evt.type === 'plan' && evt.planId === String(planId))) {
        clearTimeout(timer.current);
        timer.current = setTimeout(load, 250); // coalesce bursts of votes
      }
    });
    return () => {
      unwatch();
      unsub();
    };
  }, [planId, load, watchPlan, subscribe]);

  const vote = useCallback(
    async (item) => {
      const up = !item.myVote;
      // My face joins (or leaves) the voters at once, too.
      const voters = (ids, mine) => {
        const rest = (ids || []).filter((id) => String(id) !== String(userId));
        return mine && userId ? [...rest, String(userId)] : rest;
      };
      const patch = (mine, delta) => (p) => ({
        ...p,
        items: p.items.map((i) =>
          i._id === item._id
            ? {
                ...i,
                myVote: mine,
                voteCount: i.voteCount + delta,
                voterIds: voters(i.voterIds, mine),
              }
            : i
        ),
      });
      setPlan(patch(up, up ? 1 : -1));
      try {
        const res = await votePlanItem(planId, item._id, up);
        setPlan((p) => ({
          ...p,
          items: p.items.map((i) => (i._id === item._id ? { ...i, ...res } : i)),
        }));
      } catch {
        setPlan(patch(!up, up ? -1 : 1));
      }
    },
    [planId, userId]
  );

  return { plan, error, gone, reload: load, vote };
}
