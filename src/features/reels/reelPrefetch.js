import { createReelPlayer } from './reelPlayerConfig';
import { absoluteMediaUrl } from '../../utils/mediaUrl';

/**
 * Gets a tape ready to play BEFORE it's opened, for tapes shown outside the
 * Reels tab (e.g. a tape someone sent you in chat). Like Instagram:
 *
 *   card on screen → prefetchReel(card) → a paused player starts
 *                    downloading the first ~2 s (see createReelPlayer)
 *   tap            → the viewer's player pool takes that player
 *                    (takePrefetchedPlayer) and it plays straight away.
 *
 * Limits, so it never eats memory or data:
 *  - at most MAX players at once; adding one more releases the oldest,
 *  - a player nobody takes within MAX_AGE_MS is released,
 *  - each one buffers at most 2.5 MB (PRELOAD_BUFFER), and those bytes
 *    land in the on-device video cache, so they're not wasted.
 */

const MAX = 3;
const MAX_AGE_MS = 2 * 60 * 1000;

// reel id → { player, timer }. A Map keeps insertion order: first = oldest.
const prefetched = new Map();

function drop(id) {
  const entry = prefetched.get(id);
  if (!entry) return;
  clearTimeout(entry.timer);
  entry.player.release();
  prefetched.delete(id);
}

/**
 * Start downloading this tape's first seconds. Safe to call often: a tape
 * that's already prefetched is left alone.
 * @param {{ _id: string, mediaUrl?: string, thumbnailUrl?: string }} card
 */
export function prefetchReel(card) {
  const id = card?._id && String(card._id);
  const mediaUrl = absoluteMediaUrl(card?.mediaUrl);
  if (!id || !mediaUrl || prefetched.has(id)) return;

  // Full: make room by releasing the oldest.
  if (prefetched.size >= MAX) drop(prefetched.keys().next().value);

  try {
    const player = createReelPlayer({
      mediaUrl,
      thumbnailUrl: absoluteMediaUrl(card.thumbnailUrl),
    });
    const timer = setTimeout(() => drop(id), MAX_AGE_MS);
    prefetched.set(id, { player, timer });
  } catch {
    // Couldn't make a player: the viewer will just load the video itself.
  }
}

/** The prefetched player for this tape, if any. The caller owns (and releases) it from now on. */
export function takePrefetchedPlayer(reelId) {
  const id = reelId && String(reelId);
  const entry = id && prefetched.get(id);
  if (!entry) return null;
  clearTimeout(entry.timer);
  prefetched.delete(id);
  return entry.player;
}
