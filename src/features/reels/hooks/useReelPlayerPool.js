import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigation } from '@react-navigation/native';
import { playerSlots } from '../utils/playerSlots';
import { ACTIVE_BUFFER, PRELOAD_BUFFER, createReelPlayer } from '../reelPlayerConfig';
import { takeWarmPlayer } from '../reelsWarmup';
import { takePrefetchedPlayer } from '../reelPrefetch';

/**
 * A pool of video players for a reel list, owned by the SCREEN instead of
 * by each ReelItem. That way:
 *
 *  - The next 5 reels start downloading before you get to them (the
 *    FlatList only renders the reels right around you, so players inside
 *    ReelItem could never look that far ahead).
 *  - Leaving the tab keeps every player (paused). Coming back just presses
 *    play on a video that's already buffered: no reload, no ~300 ms wait.
 *  - The first reel's player may already exist when the tab opens: the
 *    warm-up (reels/reelsWarmup.js) made it in the background, and the
 *    pool adopts it instead of starting a new download.
 *  - Every byte goes into the on-device video cache (`useCaching`, see
 *    reels/videoCache.js), so a reel you scroll back to, or watch again
 *    tomorrow, plays from the phone instead of the network.
 *
 * Memory: only the reel on screen buffers normally (10 s ahead). The others
 * buffer just their first ~2 s (≈1–2 MB at 1080p), capped at 2.5 MB each, so
 * 7 players stay under ~23 MB together. Before this, reels used the
 * default ~50 s buffers and crashed 128 MB phones (see useReelPlayback).
 *
 * Never plays off-screen: leaving the screen (another tab, a pushed
 * screen) pauses every player right away, straight from the navigation
 * event, and any player that starts playing while the screen is hidden is
 * paused again at once. See "Background playback guard" below.
 *
 * Usage:
 *   const playerFor = useReelPlayerPool(loopedReels, activeIndex);
 *   <ReelItem player={playerFor(index)} … />   // null = show the thumbnail
 */

// How many reels around the one on screen get a player.
export const PRELOAD_AHEAD = 5;
export const KEEP_BEHIND = 1;

/**
 * @param {Array} list  exactly what the FlatList renders (looped or not)
 * @param {number} activeIndex
 * @returns {(index: number) => import('expo-video').VideoPlayer | null}
 */
export function useReelPlayerPool(list, activeIndex) {
  const poolRef = useRef(new Map()); // reel id → { player, role, sub }
  const [version, setVersion] = useState(0); // bumped when players are added

  // ── Background playback guard ─────────────────────────────────────────
  // Bug this fixes: switching tabs fast, the reel kept playing (with sound)
  // behind the new tab. Pausing used to depend on React re-rendering the
  // reel with isActive=false, and that render can come too late or never:
  // a hidden tab is frozen (freezeOnBlur), and a "play" queued just before
  // you left could still run after. So pausing no longer waits on React:
  //  1. On 'blur' (fired the moment you leave), pause every player directly.
  //  2. Each player is watched: if it starts playing while the screen is
  //     hidden, for any reason, it's paused immediately.
  //  3. On 'focus', the reel you were watching carries on, if it was playing.
  const navigation = useNavigation();
  const focusedRef = useRef(navigation.isFocused());
  const activeIdRef = useRef(null); // reel on screen (kept by the effect below)
  const resumeOnFocusRef = useRef(false);

  useEffect(() => {
    const offBlur = navigation.addListener('blur', () => {
      focusedRef.current = false;
      const active = poolRef.current.get(activeIdRef.current);
      resumeOnFocusRef.current = Boolean(active?.player.playing);
      for (const { player } of poolRef.current.values()) player.pause();
    });
    const offFocus = navigation.addListener('focus', () => {
      focusedRef.current = true;
      if (resumeOnFocusRef.current) poolRef.current.get(activeIdRef.current)?.player.play();
      resumeOnFocusRef.current = false;
    });
    return () => {
      offBlur();
      offFocus();
    };
  }, [navigation]);

  // Pause this player whenever it starts playing while the screen is hidden.
  const guard = (player) =>
    player.addListener('playingChange', ({ isPlaying }) => {
      if (isPlaying && !focusedRef.current) player.pause();
    });

  const slots = useMemo(
    () => playerSlots(list, activeIndex, { ahead: PRELOAD_AHEAD, behind: KEEP_BEHIND }),
    [list, activeIndex]
  );

  useEffect(() => {
    const pool = poolRef.current;
    const wanted = new Map(); // reel id → reel
    slots.forEach((id, index) => wanted.set(id, list[index]));
    const activeId = slots.get(activeIndex);
    activeIdRef.current = activeId;

    // 1. Release players that fell out of the window (frees memory).
    for (const [id, entry] of pool) {
      if (!wanted.has(id)) {
        entry.sub.remove();
        entry.player.release();
        pool.delete(id);
      }
    }

    // 2. Create players for reels that just entered it. They start
    //    downloading at once, paused (see createReelPlayer). A player that
    //    already exists for this reel is adopted instead: one the Reels
    //    warm-up made, or one prefetched from a chat card (reelPrefetch.js).
    let added = false;
    for (const [id, reel] of wanted) {
      if (pool.has(id)) continue;
      const player = takeWarmPlayer(id) || takePrefetchedPlayer(id) || createReelPlayer(reel);
      if (!focusedRef.current) player.pause(); // created while hidden: stay quiet
      pool.set(id, { player, role: 'preload', sub: guard(player) });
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
      for (const { player, sub } of pool.values()) {
        sub.remove();
        player.release();
      }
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
