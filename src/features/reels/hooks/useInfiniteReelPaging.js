import { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { useFocusEffect } from '@react-navigation/native';

const LOOP_REPEATS = 60;

/**
 * Paging for a vertical reel list, in one of two modes:
 *
 *  - loop (default): the "endless" illusion for a short, complete list.
 *    Repeats the reels many times and starts the viewport in the middle
 *    repeat, then silently re-centers the scroll position whenever it nears
 *    either edge, so paging feels infinite in both directions without
 *    rendering an unbounded list.
 *  - loop: false: a plain list for a feed that loads more pages as you
 *    scroll. New pages are appended below, so the position must NOT jump
 *    (looping would rebuild the whole repeated list on every page).
 *
 * @param {Array} reels
 * @param {number} reelHeight
 * @param {number} [initial] - which reel to open on (profile / agency viewers)
 * @param {{loop?: boolean, resetKey?: any}} [options]
 *   resetKey: change it to jump back to the start (e.g. a tape was just
 *   pinned to the top of the feed, see ReelsScreen).
 */
export function useInfiniteReelPaging(
  reels,
  reelHeight,
  initial = 0,
  { loop = true, resetKey = null } = {}
) {
  const [activeIndex, setActiveIndexState] = useState(0);
  // The same index as a ref, so effects that run in the same commit as a
  // reset (the focus scroll below) already see the new value.
  const activeRef = useRef(0);
  const setActiveIndex = useCallback((i) => {
    activeRef.current = i;
    setActiveIndexState(i);
  }, []);
  const listRef = useRef(null);

  const onViewableItemsChanged = useRef(({ viewableItems }) => {
    if (viewableItems.length > 0) {
      setActiveIndex(viewableItems[0].index ?? 0);
    }
  }).current;
  const viewabilityConfig = useRef({ itemVisiblePercentThreshold: 70 }).current;

  const loopedReels = useMemo(() => {
    if (!reels.length) return [];
    if (!loop) return reels;
    return Array.from({ length: LOOP_REPEATS }, () => reels).flat();
  }, [reels, loop]);

  // First item of the middle repeat; `startIndex` is where the viewport opens.
  const base = loop && reels.length ? Math.floor(LOOP_REPEATS / 2) * reels.length : 0;
  const startIndex = reels.length ? base + initial : 0;

  // Looping: the repeated list is rebuilt whenever the count changes, so move
  // to the new start. Plain list: only on the first load, since later pages
  // are added below the reel being watched. A new resetKey: always.
  const placedRef = useRef(false);
  const lastResetKey = useRef(resetKey);
  useEffect(() => {
    if (!reels.length) {
      placedRef.current = false;
      return;
    }
    const reset = resetKey !== lastResetKey.current;
    lastResetKey.current = resetKey;
    if (loop || !placedRef.current || reset) setActiveIndex(startIndex);
    placedRef.current = true;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reels.length, resetKey]);

  // Re-syncing the scroll position on refocus guards against a known RN FlatList
  // quirk where returning from a pushed screen (e.g. CreatorProfile) can leave
  // rendered items visually out of sync with their real offsets, causing overlap.
  useFocusEffect(
    useCallback(() => {
      if (reels.length) {
        listRef.current?.scrollToOffset({
          offset: activeRef.current * reelHeight,
          animated: false,
        });
      }
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [reels.length, reelHeight, resetKey])
  );

  const getItemLayout = useCallback(
    (_, index) => ({ length: reelHeight, offset: reelHeight * index, index }),
    [reelHeight]
  );

  const handleMomentumEnd = useCallback(
    (e) => {
      if (!reels.length || !loop) return;
      const offsetY = e.nativeEvent.contentOffset.y;
      const index = Math.round(offsetY / reelHeight);
      const edgeBuffer = reels.length * 3;
      if (index < edgeBuffer || index > loopedReels.length - edgeBuffer) {
        const mod = ((index % reels.length) + reels.length) % reels.length;
        const recenteredIndex = base + mod;
        listRef.current?.scrollToOffset({
          offset: recenteredIndex * reelHeight,
          animated: false,
        });
      }
    },
    [reels.length, loopedReels.length, base, reelHeight, loop]
  );

  return {
    listRef,
    loopedReels,
    startIndex,
    activeIndex,
    onViewableItemsChanged,
    viewabilityConfig,
    getItemLayout,
    handleMomentumEnd,
  };
}

export default useInfiniteReelPaging;
