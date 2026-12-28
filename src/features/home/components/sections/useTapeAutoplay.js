import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppState, useWindowDimensions } from 'react-native';
import { useVideoPlayer } from 'expo-video';
import { useIsFocused } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { tabBarHeightFor } from '../../../../navigation/GlassTabBar';

const MIN_VISIBLE = 0.6;
const PROGRESS_MS = 250; // progress bar refresh while playing
const BUFFER = {
  preferredForwardBufferDuration: 6,
  minBufferForPlayback: 1,
  maxBufferBytes: 6 * 1024 * 1024,
};

/**
 * Muted, looping autoplay for Home's tape card: plays only while ≥60% of the
 * card is on screen, Home is the focused tab and the app is in the
 * foreground. `scrollBus` (a Set of listeners) is pinged on every scroll.
 * Sound starts off; `toggleMute` turns it on, and it goes off again whenever
 * playback stops (scrolled away, Home not focused, app in background).
 * Returns the player, whether video is ready (else show the thumbnail), its
 * duration once known, the player's real `muted` state and `onProgress`
 * (subscribe to 0–1 progress, so only the bar re-renders, not the card).
 */
export function useTapeAutoplay({ url, viewRef, scrollBus }) {
  const focused = useIsFocused();
  const insets = useSafeAreaInsets();
  const { height: winH } = useWindowDimensions();
  const [visible, setVisible] = useState(false);
  const [appActive, setAppActive] = useState(AppState.currentState === 'active');
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [duration, setDuration] = useState(null);
  const bottom = winH - tabBarHeightFor(insets);
  const lastCheck = useRef(0);

  const source = useMemo(
    () =>
      !url || failed ? null : /\.m3u8(\?|$)/.test(url) ? { uri: url, contentType: 'hls' } : url,
    [url, failed]
  );
  const player = useVideoPlayer(source, (p) => {
    p.loop = true;
    p.muted = true;
    p.bufferOptions = BUFFER;
  });
  const [muted, setMuted] = useState(true);

  // Visibility: measure on scroll (throttled) and once after layout.
  useEffect(() => {
    const check = () => {
      const now = Date.now();
      if (now - lastCheck.current < 120) return;
      lastCheck.current = now;
      viewRef.current?.measureInWindow((x, y, w, h) => {
        if (!h) return;
        const shown = Math.max(0, Math.min(y + h, bottom) - Math.max(y, insets.top));
        setVisible(shown / h >= MIN_VISIBLE);
      });
    };
    const first = setTimeout(check, 400);
    scrollBus?.add(check);
    return () => {
      clearTimeout(first);
      scrollBus?.delete(check);
    };
  }, [viewRef, scrollBus, bottom, insets.top]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => setAppActive(s === 'active'));
    return () => sub.remove();
  }, []);

  useEffect(() => {
    if (!player || !source) return undefined;
    const sub = player.addListener('statusChange', ({ status }) => {
      if (status === 'readyToPlay') {
        setReady(true);
        if (player.duration > 0) setDuration(player.duration);
      } else if (status === 'error') {
        setFailed(true); // stay on the thumbnail
      }
    });
    // The speaker icon follows the player's real state, not a guess.
    const mutedSub = player.addListener('mutedChange', (e) => setMuted(e.muted));
    return () => {
      sub.remove();
      mutedSub.remove();
    };
  }, [player, source]);

  const toggleMute = useCallback(() => {
    try {
      if (player) player.muted = !player.muted;
    } catch {
      // player released
    }
  }, [player]);

  // Progress (0–1) for the bar. Reads the player's position 4×/s while it
  // plays rather than relying on `timeUpdate` events: the player is created
  // before the tape loads and gets its video swapped in, and after that swap
  // the events don't reliably arrive (the bar sat at 0).
  const durationRef = useRef(null);
  durationRef.current = duration;
  const onProgress = useCallback(
    (fn) => {
      if (!player || !source) return () => {};
      // Length: the player's, else the one from load, else learned from the
      // first loop (some streams report 0 until much later).
      let learned = 0;
      let maxSeen = 0;
      const tick = () => {
        try {
          const t = player.currentTime;
          if (!(t >= 0)) return;
          if (t + 0.5 < maxSeen) learned = maxSeen; // looped: that was the full length
          maxSeen = Math.max(maxSeen, t);
          const reported = player.duration > 0 ? player.duration : durationRef.current;
          const d = reported > 0 && Number.isFinite(reported) ? reported : learned;
          if (d > 0) fn(Math.min(1, Math.max(0, t / d)));
        } catch {
          // player released while navigating away
        }
      };
      tick();
      const id = setInterval(tick, PROGRESS_MS);
      return () => clearInterval(id);
    },
    [player, source]
  );

  const shouldPlay = Boolean(source) && visible && focused && appActive;
  useEffect(() => {
    if (!player || !source) return;
    try {
      if (shouldPlay) player.play();
      else {
        player.pause();
        player.muted = true; // back to silent once it's off screen
      }
    } catch {
      // player released while navigating away
    }
  }, [player, source, shouldPlay]);

  return {
    player,
    showVideo: Boolean(source) && ready,
    duration,
    muted,
    toggleMute,
    onProgress,
  };
}
