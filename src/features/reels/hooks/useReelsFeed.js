import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getReelsPage } from '../../../api/reels';
import { useAuth } from '../../../hooks/useAuth';
import { useTripLedger } from '../../../hooks/useTripLedger';
import { readyWarmPage, takeWarmPage } from '../reelsWarmup';
import { useReelEngagement } from '../context/ReelEngagementContext';

/**
 * Backend reels with the reels posted in the app (on-device ledger, newest
 * first) on top. A ledger reel that was also mirrored to the backend
 * replaces its backend copy, since only the ledger one knows its trip.
 */
export function mergeReels(backendReels, ledgerReels) {
  const mirrored = new Set(ledgerReels.map((r) => r.backendId).filter(Boolean));
  return [...ledgerReels, ...backendReels.filter((r) => !mirrored.has(r._id))];
}

/**
 * The reels feed, one page (10 reels) at a time.
 *
 *  - On mount: uses the first page the warm-up already fetched (see
 *    reels/reelsWarmup.js): no spinner at all if it has arrived, or it
 *    waits for that request instead of sending a second one. Without a
 *    warm-up it loads the first page itself.
 *  - loadMore(): loads the page after the last one (call it a few reels
 *    before the end). Safe to call repeatedly: it does nothing while a page
 *    is already loading, or once the server says there are no more.
 *  - hasMore: false once the last page is in.
 *  - singlePage: the whole feed fit in the first page. Decided once per
 *    load (not updated by loadMore), so the screen can pick "loop the short
 *    list" vs "plain list that grows" without switching mid-scroll.
 *  - error + retry: a failed FIRST page isn't mistaken for "no reels yet".
 *    A failed later page just stops quietly; the next loadMore tries again.
 */
export function useReelsFeed() {
  const { ledger } = useTripLedger();
  const engagement = useReelEngagement();
  const rememberLiked = engagement?.rememberLiked;
  const { user } = useAuth();
  const userId = user?._id ?? null;

  // The warm-up's first page, if it's already here: start with it.
  const [initial] = useState(() => readyWarmPage(userId));

  const [backendReels, setReels] = useState(initial?.reels ?? []);
  const [loading, setLoading] = useState(!initial);
  const [error, setError] = useState(false);
  const [hasMore, setHasMore] = useState(initial?.hasMore ?? false);
  const [singlePage, setSinglePage] = useState(initial ? !initial.hasMore : true);

  // Refs, not state: they're read inside loadMore and must be current
  // immediately, without waiting for a re-render.
  const cursorRef = useRef(initial?.nextCursor ?? null);
  const busyRef = useRef(false);

  // `useWarm`: take the warm-up's page if it's still on its way (first load
  // only; Retry always asks the server again).
  const load = useCallback(async (useWarm = false) => {
    busyRef.current = true;
    setLoading(true);
    setError(false);
    try {
      const page = (useWarm && (await takeWarmPage(userId))) || (await getReelsPage());
      cursorRef.current = page.nextCursor;
      setReels(page.reels);
      setHasMore(page.hasMore);
      setSinglePage(!page.hasMore);
      rememberLiked?.(page.reels);
    } catch (err) {
      console.warn('[useReelsFeed] Error fetching reels:', err);
      setError(true);
    } finally {
      busyRef.current = false;
      setLoading(false);
    }
  }, [rememberLiked, userId]);

  const loadMore = useCallback(async () => {
    if (busyRef.current || !hasMore || !cursorRef.current) return;
    busyRef.current = true;
    try {
      const page = await getReelsPage(cursorRef.current);
      cursorRef.current = page.nextCursor;
      // Skip any reel we already have (cheap insurance against duplicates).
      setReels((prev) => {
        const have = new Set(prev.map((r) => r._id));
        return [...prev, ...page.reels.filter((r) => !have.has(r._id))];
      });
      setHasMore(page.hasMore);
      rememberLiked?.(page.reels);
    } catch (err) {
      console.warn('[useReelsFeed] Error fetching next page:', err);
    } finally {
      busyRef.current = false;
    }
  }, [hasMore, rememberLiked]);

  // First page, once, when the screen opens.
  useEffect(() => {
    if (initial) {
      takeWarmPage(userId); // mark it used
      rememberLiked?.(initial.reels);
    } else {
      load(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const reels = useMemo(() => mergeReels(backendReels, ledger.reels), [backendReels, ledger.reels]);

  // Posted reels still show when the backend feed can't be reached.
  return {
    reels,
    loading,
    error: error && !reels.length,
    retry: () => load(),
    loadMore,
    hasMore,
    singlePage,
  };
}

export default useReelsFeed;
