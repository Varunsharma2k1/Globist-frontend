import { useEffect, useRef, useState } from 'react';
import { useVideoPlayer } from 'expo-video';

// Controls flash on tap and fade out quickly, paused or not (tap the reel to resume).
const CONTROLS_AUTO_HIDE_MS = 800;

// Keep each player's memory small. Defaults buffer ~50 s of video per player,
// which on 128 MB-heap phones (e.g. Redmi A-series) crashed the app with
// OutOfMemoryError after a couple of minutes of looping reels.
const BUFFER_OPTIONS = {
  preferredForwardBufferDuration: 10, // seconds ahead
  minBufferForPlayback: 1, // start as soon as 1 s is ready
  maxBufferBytes: 8 * 1024 * 1024, // Android hard cap per player
  prioritizeTimeOverSizeThreshold: false,
};

/**
 * A single reel's play/pause, mute and controls-visibility state, plus its
 * video player. Colocated here (rather than inline in ReelItem) so the player
 * lifecycle — play/pause effects tied to `isActive`, mute sync, and the
 * auto-hiding controls timer — can be reasoned about apart from the rendering.
 *
 * Where the player comes from:
 *  - `player` given (a player or null): the screen's pool owns it (see
 *    useReelPlayerPool). null = this reel has no player right now, so the
 *    thumbnail shows. The feed and the profile/agency viewers work this way.
 *  - `player` left out (undefined): this hook makes its own, e.g. the
 *    "preview before posting" screen, which plays a local file.
 *
 * @param {Object} params
 * @param {string} [params.mediaUrl]
 * @param {import('expo-video').VideoPlayer|null} [params.player] - from the screen's pool
 * @param {boolean} [params.shouldLoad=true] - own-player mode only: false = no media loaded
 * @param {boolean} params.isActive - whether this reel is the one currently on screen
 * @param {boolean} params.muted
 * @param {() => void} [params.onToggleMute] - parent-owned mute toggle (mute is shared across the feed)
 */
export function useReelPlayback({
  mediaUrl,
  player: pooledPlayer,
  shouldLoad = true,
  isActive,
  muted,
  onToggleMute,
}) {
  const pooled = pooledPlayer !== undefined;
  const hasVideo = Boolean(mediaUrl);
  const [paused, setPaused] = useState(false);
  const [controlsVisible, setControlsVisible] = useState(false);
  const hideTimerRef = useRef(null);

  const clearHideTimer = () => {
    if (hideTimerRef.current) {
      clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
  };

  // Reveal the play/pause + mute controls, then hide them shortly after.
  const revealControls = () => {
    setControlsVisible(true);
    clearHideTimer();
    hideTimerRef.current = setTimeout(() => setControlsVisible(false), CONTROLS_AUTO_HIDE_MS);
  };

  useEffect(() => clearHideTimer, []);

  // Own-player mode only (with a pool, `source` stays null so the hook's
  // player never loads anything). HLS (.m3u8) or MP4.
  const source =
    pooled || !hasVideo || !shouldLoad
      ? null
      : /\.m3u8(\?|$)/.test(mediaUrl)
        ? { uri: mediaUrl, contentType: 'hls' }
        : mediaUrl;
  const ownPlayer = useVideoPlayer(source, (p) => {
    p.loop = true;
    p.muted = muted;
    p.bufferOptions = BUFFER_OPTIONS;
  });
  const player = pooled ? pooledPlayer : ownPlayer;
  const isLoaded = pooled ? Boolean(pooledPlayer) : Boolean(source);

  useEffect(() => {
    if (!hasVideo || !player || !isLoaded) return;
    if (isActive && !paused) {
      player.play();
    } else {
      player.pause();
    }
  }, [isActive, paused, hasVideo, player, isLoaded]);

  // Always resume playing (not paused) when a reel becomes active again.
  useEffect(() => {
    if (!isActive) setPaused(false);
  }, [isActive]);

  // Like Instagram: a reel you scroll away from goes back to its start, so
  // it plays from the beginning next time. Done on LEAVING (not on arriving)
  // so the reel already sits on its first frame when it comes back: no jump
  // from the old frame to the first one. (Pooled players are also reset by
  // useReelPlayerPool, which still sees them after this item scrolls away.)
  useEffect(() => {
    if (!isActive && player && isLoaded) {
      player.currentTime = 0;
    }
  }, [isActive, player, isLoaded]);

  useEffect(() => {
    if (player) player.muted = muted;
  }, [muted, player]);

  // Has the video drawn its first frame? Until then ReelPoster covers it
  // (a video view is black before that). VideoView's onFirstFrameRender
  // calls onFirstFrame; a new player starts over.
  const [frameReady, setFrameReady] = useState(false);
  useEffect(() => {
    setFrameReady(false);
  }, [player]);
  const onFirstFrame = () => setFrameReady(true);

  // Safety net, in case that event never arrives: once the active video is
  // playing past its first moments, frames are on screen, so show it.
  useEffect(() => {
    if (!isActive || !isLoaded || !player || frameReady) return undefined;
    const check = setInterval(() => {
      if (player.playing && player.currentTime > 0.3) setFrameReady(true);
    }, 500);
    return () => clearInterval(check);
  }, [isActive, isLoaded, player, frameReady]);

  const handleTogglePlay = () => {
    setPaused((prev) => {
      const next = !prev;
      revealControls();
      return next;
    });
  };

  const handleToggleMute = () => {
    onToggleMute?.();
    revealControls();
  };

  return {
    hasVideo,
    isLoaded,
    player,
    frameReady,
    onFirstFrame,
    paused,
    controlsVisible,
    handleTogglePlay,
    handleToggleMute,
  };
}

export default useReelPlayback;
