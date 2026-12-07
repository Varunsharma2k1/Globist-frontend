import { setVideoCacheSizeAsync } from 'expo-video';

/**
 * The on-device video cache: reels you've watched or preloaded are kept on
 * the phone's disk, so watching them again needs no download.
 *
 *  - Only sources with `useCaching: true` go in it (see useReelPlayerPool).
 *  - When it's full, the videos used longest ago are deleted first.
 *  - The OS may also clear it when the phone runs low on space. That's fine:
 *    it's only a cache, the video just downloads again.
 *
 * 256 MB ≈ 800 reels' first seconds, or ~100 whole 20 s reels at 720p.
 * (expo-video's default is 1 GB, too much for a travel app on a budget phone.)
 */
const CACHE_BYTES = 256 * 1024 * 1024;

/**
 * Call once at startup, BEFORE any video player exists: expo-video refuses
 * to change the size while a player is alive. The setting is saved, so a
 * failure here (e.g. Expo Go) just keeps the previous size.
 */
export function configureVideoCache() {
  setVideoCacheSizeAsync(CACHE_BYTES).catch(() => {});
}
