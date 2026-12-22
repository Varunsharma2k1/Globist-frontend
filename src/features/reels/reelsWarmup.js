import { Image } from 'expo-image';
import { getReelsPage } from '../../api/reels';
import { createReelPlayer } from './reelPlayerConfig';

/**
 * Gets the Reels tab ready BEFORE it's opened, like Instagram does:
 *
 *   1. the first feed page, so the tab shows reels with no spinner,
 *   2. the first 3 reels' cover pictures,
 *   3. a paused player for the first reel, already downloading its first
 *      ~2 s, so it plays the moment the tab opens.
 *
 * The Reels screen takes them over (takeWarmPage / takeWarmPlayer). Anything
 * not taken within 5 minutes is thrown away, so an old page is never shown
 * and an unused player doesn't sit in memory.
 *
 * Cost: one small request (~7 KB) and up to 2.5 MB of video per app open,
 * which also lands in the on-device video cache. With Data Saver on, the
 * video part is skipped.
 *
 * Everything here fails quietly: if the warm-up doesn't work, the screen
 * just loads the feed itself, as it did before.
 */

const MAX_AGE_MS = 5 * 60 * 1000;
const COVERS = 3;

// The current warm-up: { userId, at, promise, page, player, reelId, timer }.
let warm = null;
// Once the Reels tab has opened it loads for itself; warming again would only waste data.
let opened = false;

function clear() {
  if (!warm) return;
  clearTimeout(warm.timer);
  warm.player?.release();
  warm = null;
}

const isFresh = (userId) =>
  Boolean(warm) && warm.userId === userId && Date.now() - warm.at < MAX_AGE_MS;

/**
 * Start warming up the Reels tab. Call it once the app has settled (see
 * BottomTabNavigator). Safe to call again: it does nothing while a fresh
 * warm-up for the same user exists, or after the tab has been opened.
 *
 * @param {{ userId?: string|null, withVideo?: boolean }} [opts]
 *   userId: who is signed in (the page says which reels *they* liked)
 *   withVideo: false = page + covers only (Data Saver)
 */
export function warmUpReels({ userId = null, withVideo = true } = {}) {
  if (opened || isFresh(userId)) return;
  clear();

  const entry = { userId, at: Date.now(), page: null, player: null, reelId: null };
  entry.timer = setTimeout(() => warm === entry && clear(), MAX_AGE_MS);
  entry.promise = getReelsPage()
    .then((page) => {
      if (warm !== entry) return page; // a newer warm-up replaced this one
      entry.page = page;
      page.reels.slice(0, COVERS).forEach((r) => {
        if (r.thumbnailUrl) Image.prefetch(r.thumbnailUrl, 'memory-disk').catch(() => {});
      });
      const first = page.reels[0];
      if (withVideo && first) {
        entry.player = createReelPlayer(first);
        entry.reelId = first._id;
      }
      return page;
    })
    .catch(() => {
      if (warm === entry) clear();
      return null; // the screen will fetch the page itself
    });
  warm = entry;
}

/** The warm first page if it has already arrived, else null. Doesn't hand it out. */
export function readyWarmPage(userId = null) {
  return isFresh(userId) ? warm.page : null;
}

/**
 * Hand the warm first page to the Reels screen: a promise of the page, or
 * of null if it failed. Returns null if there's nothing fresh for this
 * user. Each page is handed out once.
 */
export function takeWarmPage(userId = null) {
  opened = true;
  if (!isFresh(userId) || !warm.promise) return null;
  const promise = warm.promise;
  warm.promise = null;
  warm.page = null;
  return promise;
}

/** The warm player for this reel, if there is one. The caller owns (and releases) it from now on. */
export function takeWarmPlayer(reelId) {
  if (!warm?.player || warm.reelId !== reelId) return null;
  const player = warm.player;
  warm.player = null;
  return player;
}
