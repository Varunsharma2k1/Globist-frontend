import { useEffect, useMemo, useRef, useState } from 'react';
import { AppState, useWindowDimensions } from 'react-native';
import { useVideoPlayer } from 'expo-video';
import { useIsFocused } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { tabBarHeightFor } from '../../../../navigation/GlassTabBar';

const MIN_VISIBLE = 0.6;
const BUFFER = {
  preferredForwardBufferDuration: 6,
  minBufferForPlayback: 1,
  maxBufferBytes: 6 * 1024 * 1024,
};

/**
 * Muted, looping autoplay for Home's tape card: plays only while ≥60% of the
 * card is on screen, Home is the focused tab and the app is in the
 * foreground. `scrollBus` (a Set of listeners) is pinged on every scroll.
 * Returns the player, whether video is ready (else show the thumbnail) and
 * its duration once known.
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
    return () => sub.remove();
  }, [player, source]);

  const shouldPlay = Boolean(source) && visible && focused && appActive;
  useEffect(() => {
    if (!player || !source) return;
    try {
      if (shouldPlay) player.play();
      else player.pause();
    } catch {
      // player released while navigating away
    }
  }, [player, source, shouldPlay]);

  return { player, showVideo: Boolean(source) && ready, duration };
}
