import { createVideoPlayer } from 'expo-video';
import { Image } from 'expo-image';

/**
 * How a reel's video player is set up. Shared by the player pool (the
 * Reels screen) and the warm-up (reelsWarmup.js), so a player made early by
 * the warm-up is exactly the same as one the pool would have made.
 */

// The reel being watched: a real buffer, starts after 1 s is ready.
export const ACTIVE_BUFFER = {
  preferredForwardBufferDuration: 10,
  minBufferForPlayback: 1,
  maxBufferBytes: 8 * 1024 * 1024,
  prioritizeTimeOverSizeThreshold: false,
};

// Reels waiting their turn: just enough to start instantly. 2.5 MB holds the
// first ~2 s of a busy 1080p shot (up to 8 Mbit/s, see the server's
// transcode job), so even sharp reels start without waiting.
export const PRELOAD_BUFFER = {
  preferredForwardBufferDuration: 2,
  minBufferForPlayback: 1,
  maxBufferBytes: 2.5 * 1024 * 1024,
  prioritizeTimeOverSizeThreshold: false,
};

/** Video source with on-device caching. (iOS can't cache HLS; our reels play as MP4.) */
export const sourceFor = (url) =>
  /\.m3u8(\?|$)/.test(url)
    ? { uri: url, contentType: 'hls', useCaching: true }
    : { uri: url, useCaching: true };

/**
 * A paused, looping player for `reel` that starts downloading its first
 * ~2 s right away. Its cover picture is fetched too (into expo-image's
 * cache), so ReelPoster has a picture straight away.
 */
export function createReelPlayer(reel) {
  if (reel.thumbnailUrl) Image.prefetch(reel.thumbnailUrl, 'memory-disk').catch(() => {});
  const player = createVideoPlayer(sourceFor(reel.mediaUrl));
  player.loop = true;
  player.bufferOptions = PRELOAD_BUFFER;
  return player;
}
