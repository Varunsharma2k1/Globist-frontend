import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createVideoPlayer } from 'expo-video';
import { Image } from 'expo-image';
import { playerSlots } from '../utils/playerSlots';

/**
 * A pool of video players for a reel list, owned by the SCREEN instead of
 * by each ReelItem. That way:
 *
 *  - The next 5 reels start downloading before you get to them (the
 *    FlatList only renders the reels right around you, so players inside
 *    ReelItem could never look that far ahead).
 *  - Leaving the tab keeps every player (paused). Coming back just presses
 *    play on a video that's already buffered: no reload, no ~300 ms wait.
 *  - Every byte goes into the on-device video cache (`useCaching`, see
 *    reels/videoCache.js), so a reel you scroll back to, or watch again
 *    tomorrow, plays from the phone instead of the network.
 *
 * Memory: only the reel on screen buffers normally (10 s ahead). The others
 * buffer just their first ~2 s (≈1–2 MB at 1080p), capped at 2.5 MB each, so
 * 7 players stay under ~23 MB together. Before this, reels used the
 * default ~50 s buffers and crashed 128 MB phones (see useReelPlayback).
 *
 * Usage:
 *   const playerFor = useReelPlayerPool(loopedReels, activeIndex);
 *   <ReelItem player={playerFor(index)} … />   // null = show the thumbnail
 */

// How many reels around the one on screen get a player.
export const PRELOAD_AHEAD = 5;
export const KEEP_BEHIND = 1;

// The reel being watched: a real buffer, starts after 1 s is ready.
const ACTIVE_BUFFER = {
  preferredForwardBufferDuration: 10,
  minBufferForPlayback: 1,
  maxBufferBytes: 8 * 1024 * 1024,
  prioritizeTimeOverSizeThreshold: false,
};
// Reels waiting their turn: just enough to start instantly. 2.5 MB holds the
// first ~2 s of a busy 1080p shot (up to 8 Mbit/s, see the server's
// transcode job), so even sharp reels start without waiting.
const PRELOAD_BUFFER = {
  preferredForwardBufferDuration: 2,
  minBufferForPlayback: 1,
  maxBufferBytes: 2.5 * 1024 * 1024,
  prioritizeTimeOverSizeThreshold: false,
};

/** Video source with on-device caching. (iOS can't cache HLS; our reels play as MP4.) */
const sourceFor = (url) =>
  /\.m3u8(\?|$)/.test(url)
    ? { uri: url, contentType: 'hls', useCaching: true }
    : { uri: url, useCaching: true };

/**
 * @param {Array} list  exactly what the FlatList renders (looped or not)
 * @param {number} activeIndex
 * @returns {(index: number) => import('expo-video').VideoPlayer | null}
 */
export function useReelPlayerPool(list, activeIndex) {
  const poolRef = useRef(new Map()); // reel id → { player, role: 'active' | 'preload' }
  const [version, setVersion] = useState(0); // bumped when players are added

  const slots = useMemo(
    () => playerSlots(list, activeIndex, { ahead: PRELOAD_AHEAD, behind: KEEP_BEHIND }),
    [list, activeIndex]
  );

  useEffect(() => {
    const pool = poolRef.current;
    const wanted = new Map(); // reel id → reel
    slots.forEach((id, index) => wanted.set(id, list[index]));
    const activeId = slots.get(activeIndex);

    // 1. Release players that fell out of the window (frees memory).
    for (const [id, entry] of pool) {
      if (!wanted.has(id)) {
        entry.player.release();
        pool.delete(id);
      }
    }

    // 2. Create players for reels that just entered it. They start
    //    downloading at once, paused. Their thumbnails too (into
    //    expo-image's cache), so ReelPoster has a picture straight away.
    let added = false;
    for (const [id, reel] of wanted) {
      if (pool.has(id)) continue;
      if (reel.thumbnailUrl) Image.prefetch(reel.thumbnailUrl, 'memory-disk').catch(() => {});
      const player = createVideoPlayer(sourceFor(reel.mediaUrl));
      player.loop = true;
      player.bufferOptions = PRELOAD_BUFFER;
      pool.set(id, { player, role: 'preload' });
      added = true;
    }

    // 3. The reel on screen gets the big buffer; the rest the small one.
    //    (Only when a role changes: setting it costs a native call.)
    //    Every other player is paused HERE, by the pool that owns them. A
    //    ReelItem pauses its own player when it stops being active, but it
    //    can't if that player has just moved to another position (a looped
    //    feed repeats reels) or the item has left the screen; then the reel
    //    you left kept playing.
    for (const [id, entry] of pool) {
      const role = id === activeId ? 'active' : 'preload';
      if (role === 'preload' && entry.player.playing) entry.player.pause();
      if (entry.role !== role) {
        // The reel you just scrolled away from: rewind it, so it starts from
        // the beginning when you come back to it (like Instagram).
        if (entry.role === 'active') {
          entry.player.pause();
          entry.player.currentTime = 0;
        }
        entry.player.bufferOptions = role === 'active' ? ACTIVE_BUFFER : PRELOAD_BUFFER;
        entry.role = role;
      }
    }

    if (added) setVersion((v) => v + 1); // re-render so ReelItems get their players
  }, [slots, list, activeIndex]);

  // Screen goes away (e.g. closing a profile's reel viewer): free everything.
  useEffect(() => {
    const pool = poolRef.current;
    return () => {
      for (const { player } of pool.values()) player.release();
      pool.clear();
    };
  }, []);

  return useCallback(
    (index) => {
      const id = slots.get(index);
      return (id && poolRef.current.get(id)?.player) || null;
    },
    // `version` makes this a new function after players are added, so
    // FlatList re-renders the items that now have one.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [slots, version]
  );
}

export default useReelPlayerPool;
