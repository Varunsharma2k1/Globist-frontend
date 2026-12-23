import { getReelById } from '../../api/home';

/**
 * Tapes fetched ahead of a tap, so the Tapes tab can open one with no
 * loading step (see usePinnedReel). E.g. Home prefetches its Tape of the day
 * as soon as it shows it: tapping it then lands straight on the tape, with
 * no skeleton → list swap (which looked like a flicker).
 *
 * Small and short-lived on purpose: a few entries, each kept for a few
 * minutes so counts (likes, views) aren't shown stale for long.
 */
const TTL_MS = 5 * 60 * 1000;
const MAX = 8;
const cache = new Map(); // id -> { reel, at }
const inflight = new Map(); // id -> Promise

/** The cached tape, or null if missing or too old. Synchronous. */
export function peekReel(id) {
  if (!id) return null;
  const hit = cache.get(id);
  if (!hit) return null;
  if (Date.now() - hit.at > TTL_MS) {
    cache.delete(id);
    return null;
  }
  return hit.reel;
}

/** Fetch a tape into the cache (one request per id at a time). Never throws. */
export function prefetchReel(id) {
  if (!id || peekReel(id)) return Promise.resolve(peekReel(id));
  if (inflight.has(id)) return inflight.get(id);
  const p = getReelById(id)
    .then((reel) => {
      if (reel) {
        cache.set(id, { reel, at: Date.now() });
        if (cache.size > MAX) cache.delete(cache.keys().next().value); // oldest
      }
      return reel || null;
    })
    .catch(() => null)
    .finally(() => inflight.delete(id));
  inflight.set(id, p);
  return p;
}
