import { useEffect, useMemo, useState } from 'react';
import { getReelById } from '../../../api/home';
import { peekReel } from '../pinnedReelCache';

/**
 * A tape someone asked the Reels tab to open (e.g. tapped in a
 * notification), pinned to the top of the feed so the tab starts on it and
 * the normal feed follows, like Instagram.
 *
 * How to open one, from anywhere inside the tabs:
 *   navigation.navigate('ReelsTab', { openReelId, thumb, openKey: Date.now() })
 * `openKey` makes a second tap on the same tape jump back to it again.
 *
 * @param {object} [params]  the Reels tab's route params
 * @param {Array} feed       the normal feed's reels
 * @returns {{ reels: Array, pending: boolean, thumb?: string, resetKey: any }}
 *   reels: the feed with the pinned tape on top (and not repeated below it);
 *   pending: the tape is still loading (show a placeholder, not the feed);
 *   resetKey: changes when a new tape is pinned (pass to the paging hook).
 */
export function usePinnedReel(params, feed) {
  const { openReelId, thumb, openKey } = params || {};
  // { key, reel }: the last tape that finished loading, and which request it was for.
  const [pinned, setPinned] = useState(null);

  // Already prefetched (e.g. Home's Tape of the day)? Use it on this very
  // render: no skeleton, no list swap a moment later, so no flicker.
  const cached = openReelId && pinned?.key !== openKey ? peekReel(openReelId) : null;

  useEffect(() => {
    if (!openReelId) return undefined;
    const hit = peekReel(openReelId);
    if (hit) {
      setPinned({ key: openKey, reel: hit });
      return undefined;
    }
    let alive = true;
    getReelById(openReelId)
      .then((reel) => alive && setPinned({ key: openKey, reel }))
      // Gone or offline: drop the request and just show the feed.
      .catch(() => alive && setPinned({ key: openKey, reel: null }));
    return () => {
      alive = false;
    };
  }, [openReelId, openKey]);

  const pending = Boolean(openReelId) && pinned?.key !== openKey && !cached;
  const top = cached || (pending ? null : pinned?.reel);

  const reels = useMemo(
    () => (top ? [top, ...feed.filter((r) => r._id !== top._id)] : feed),
    [top, feed]
  );

  return { reels, pending, thumb, resetKey: top ? openKey : null };
}

export default usePinnedReel;
