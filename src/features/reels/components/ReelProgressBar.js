import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { FONTS, SPACING } from '../../../theme';

const TICK_S = 0.25; // how often the bar reads the time while this tape plays
// The touch strip the bar sits in the middle of: easy to grab with a thumb.
// ReelItem keeps this much room under the Book bar for it.
export const PROGRESS_SPACE = 32;
const BAR = 4; // bar thickness; doubles while dragging
const PREVIEW_MS = 80; // while dragging, move the video at most this often
const A11Y_STEP_S = 5; // screen-reader swipe up/down jumps this far
const THUMB = 16;

const clamp01 = (v) => {
  'worklet';
  return Math.min(1, Math.max(0, v));
};

function clock(s) {
  const t = Math.max(0, Math.floor(s || 0));
  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
}

/**
 * The bar along the bottom of a tape: how much has played, and a scrubber.
 *  - plays: glides between the player's time updates, jumps back on loop
 *  - drag sideways: the video pauses and follows your finger, a time label
 *    shows where you are, and it carries on playing from there when you let go
 *  - tap: jumps straight to that point
 * A vertical swipe still scrolls the feed (the drag only starts sideways).
 *
 * Only the tape on screen reads its time: off screen the bar sits at 0 and
 * nothing runs, so a long feed costs nothing extra.
 */
export default function ReelProgressBar({ player, active, bottom = 0 }) {
  const progress = useSharedValue(0);
  const width = useSharedValue(0);
  const scrubbing = useSharedValue(0);
  const lastPreview = useSharedValue(0);
  const dragOn = useSharedValue(false);
  const [label, setLabel] = useState(null); // "0:12 / 0:31" while dragging

  // Latest values for the gestures, which are made once (a gesture rebuilt
  // mid-drag never reports its end).
  const playerRef = useRef(player);
  playerRef.current = player;
  const activeRef = useRef(active);
  activeRef.current = active;
  const draggingRef = useRef(false);
  const resumeRef = useRef(false);
  const lastRef = useRef(0);

  // While this tape is on screen, keep the fill in step with the video.
  // Three sources for "where are we", so one failing can't freeze the bar
  // (it used to rely on `timeUpdate` events alone, and they didn't arrive
  // for the feed's pooled players):
  //  1. read player.currentTime every 250 ms
  //  2. the player's `timeUpdate` events, when they do come
  //  3. a clock: if both stand still while the video is playing, count on
  //     from the last known spot.
  // Length: the player's, else learned from the first loop.
  // Off screen nothing runs, so a long feed costs nothing.
  useEffect(() => {
    progress.value = 0;
    lastRef.current = 0;
    if (!player || !active) return undefined;
    let learned = 0;
    let maxSeen = 0;
    let known = 0; // last position a source gave us (s)
    let knownAt = Date.now();
    let fromEvent = -1;
    let lastRead = -1;

    let sub;
    try {
      player.timeUpdateEventInterval = TICK_S;
      sub = player.addListener('timeUpdate', ({ currentTime }) => {
        if (currentTime >= 0) fromEvent = currentTime;
      });
    } catch {
      // released, or events unsupported: the other sources still work
    }

    const tick = () => {
      if (draggingRef.current) return; // the finger owns the bar
      try {
        const now = Date.now();
        let read = -1;
        try {
          read = player.currentTime;
        } catch {
          read = -1;
        }
        let t;
        if (read >= 0 && read !== lastRead)
          t = read; // 1. the player moved
        else if (fromEvent >= 0 && fromEvent !== known)
          t = fromEvent; // 2. an event moved
        else if (player.playing)
          t = known + (now - knownAt) / 1000; // 3. count on
        else t = known; // paused: stay put
        lastRead = read;
        fromEvent = -1;

        if (t + 0.5 < maxSeen) learned = maxSeen; // looped: that was the full length
        maxSeen = Math.max(maxSeen, t);
        const reported = player.duration;
        const d = reported > 0 && Number.isFinite(reported) ? reported : learned;
        if (d > 0 && t > d) t %= d; // counted past the end: it looped
        known = t;
        knownAt = now;
        if (!(d > 0)) return;
        const v = Math.min(1, Math.max(0, t / d));
        // Looped back to the start: jump, don't sweep back across.
        progress.value =
          v < lastRef.current
            ? v
            : withTiming(v, { duration: TICK_S * 1000, easing: Easing.linear });
        lastRef.current = v;
      } catch {
        // player released while scrolling away
      }
    };
    const id = setInterval(tick, TICK_S * 1000);
    return () => {
      clearInterval(id);
      sub?.remove();
      try {
        player.timeUpdateEventInterval = 0; // no updates off screen
      } catch {
        // already released
      }
    };
  }, [player, active, progress]);

  /** Puts the video at `ratio` of its length. */
  const seek = useCallback((ratio) => {
    const p = playerRef.current;
    if (!p || !activeRef.current) return;
    try {
      const d = p.duration;
      if (!(d > 0)) return;
      p.currentTime = ratio * d;
      lastRef.current = ratio;
    } catch {
      // released
    }
  }, []);

  const startDrag = useCallback(() => {
    const p = playerRef.current;
    if (!p || !activeRef.current) return;
    draggingRef.current = true;
    try {
      resumeRef.current = p.playing; // a paused tape stays paused after
      p.pause();
    } catch {
      resumeRef.current = false;
    }
  }, []);

  const moveDrag = useCallback(
    (ratio) => {
      if (!draggingRef.current) return;
      seek(ratio);
      const d = playerRef.current?.duration;
      if (d > 0) setLabel(`${clock(ratio * d)} / ${clock(d)}`);
    },
    [seek]
  );

  const endDrag = useCallback(
    (ratio) => {
      if (!draggingRef.current) return;
      draggingRef.current = false;
      setLabel(null);
      seek(ratio);
      if (resumeRef.current) {
        try {
          playerRef.current?.play();
        } catch {
          // released
        }
      }
    },
    [seek]
  );

  const gesture = useMemo(() => {
    const pan = Gesture.Pan()
      .activeOffsetX([-6, 6]) // sideways starts a scrub…
      .failOffsetY([-12, 12]) // …up/down is left to the feed
      .onStart((e) => {
        dragOn.value = true;
        scrubbing.value = withTiming(1, { duration: 120 });
        progress.value = clamp01(e.x / (width.value || 1));
        scheduleOnRN(startDrag);
      })
      .onUpdate((e) => {
        const v = clamp01(e.x / (width.value || 1));
        progress.value = v;
        const now = Date.now();
        if (now - lastPreview.value >= PREVIEW_MS) {
          lastPreview.value = now;
          scheduleOnRN(moveDrag, v);
        }
      })
      // Finalize, not End: a drag cut short (the feed took over) must still
      // let go of the video, or it stays paused.
      .onFinalize(() => {
        if (!dragOn.value) return; // never started (a tap or a vertical swipe)
        dragOn.value = false;
        scrubbing.value = withTiming(0, { duration: 160 });
        scheduleOnRN(endDrag, progress.value);
      });
    const tap = Gesture.Tap()
      .maxDuration(250)
      .onEnd((e, ok) => {
        if (!ok) return;
        const v = clamp01(e.x / (width.value || 1));
        progress.value = v;
        scheduleOnRN(seek, v);
      });
    return Gesture.Race(pan, tap);
  }, [progress, width, scrubbing, lastPreview, dragOn, startDrag, moveDrag, endDrag, seek]);

  // A plain width in %: draws whatever the measured width is.
  const fillStyle = useAnimatedStyle(() => ({
    width: `${progress.value * 100}%`,
  }));
  const trackStyle = useAnimatedStyle(() => ({
    height: BAR + BAR * scrubbing.value, // 4px → 8px while dragging
  }));
  const thumbStyle = useAnimatedStyle(() => ({
    opacity: scrubbing.value,
    transform: [
      { translateX: progress.value * width.value - THUMB / 2 },
      { scale: 0.4 + 0.6 * scrubbing.value },
    ],
  }));

  // Screen readers: swipe up/down to skip 5 seconds either way.
  const onA11yAction = (e) => {
    const p = playerRef.current;
    const d = p?.duration;
    if (!(d > 0)) return;
    const step = e.nativeEvent.actionName === 'increment' ? A11Y_STEP_S : -A11Y_STEP_S;
    seek(Math.min(1, Math.max(0, ((p.currentTime || 0) + step) / d)));
  };

  return (
    <View style={[styles.wrap, { bottom }]} pointerEvents="box-none">
      {label ? (
        <View style={styles.labelBox} pointerEvents="none">
          <Text style={styles.label}>{label}</Text>
        </View>
      ) : null}
      <GestureDetector gesture={gesture}>
        <View
          style={styles.hit}
          onLayout={(e) => {
            width.value = e.nativeEvent.layout.width;
          }}
          accessible
          accessibilityRole="adjustable"
          accessibilityLabel="Tape progress"
          accessibilityHint="Swipe up or down to skip 5 seconds"
          accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
          onAccessibilityAction={onA11yAction}
        >
          <Animated.View style={[styles.track, trackStyle]}>
            <Animated.View style={[styles.fill, fillStyle]} />
          </Animated.View>
          <Animated.View style={[styles.thumb, thumbStyle]} pointerEvents="none" />
        </View>
      </GestureDetector>
    </View>
  );
}

// White on the video in both themes, like the other overlays on a tape.
const styles = StyleSheet.create({
  // Same side margins as the Book bar, so the two line up.
  wrap: { position: 'absolute', left: 0, right: 0, paddingHorizontal: SPACING.md },
  hit: { height: PROGRESS_SPACE, justifyContent: 'center' },
  track: {
    height: BAR,
    borderRadius: BAR,
    overflow: 'hidden',
    backgroundColor: 'rgba(255,255,255,0.3)',
  },
  fill: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    backgroundColor: 'rgba(255,255,255,0.95)',
  },
  thumb: {
    position: 'absolute',
    left: 0,
    top: (PROGRESS_SPACE - THUMB) / 2,
    width: THUMB,
    height: THUMB,
    borderRadius: THUMB / 2,
    backgroundColor: '#FFFFFF',
  },
  labelBox: {
    alignSelf: 'center',
    marginBottom: 12,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: 'rgba(0,0,0,0.55)',
  },
  label: {
    ...FONTS.semibold,
    color: '#FFFFFF',
    fontSize: 15,
    fontVariant: ['tabular-nums'],
  },
});
