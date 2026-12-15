import React, { useEffect, useRef } from 'react';
import { Animated, PanResponder, View, Text, Image, Pressable, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CheckCircle2, RotateCw, X } from 'lucide-react-native';
import { useTheme } from '../../../hooks/useTheme';
import { FONTS } from '../../../theme';
import { useReelUpload, retryUpload, dismissUpload, swipeAwayUpload } from '../uploadQueue';

const BAR_HEIGHT = 3;
// Swipe the banner away like a notification: up, or sideways.
const SWIPE_UP = 30; // px up
const SWIPE_SIDE = 90; // px left or right
const FLY_MS = 180;

/**
 * Drag handling for "swipe it away". The banner follows the finger (up or
 * sideways, never down); let go past the threshold and it flies off, then
 * `onAway` runs. A short drag springs back.
 */
function useSwipeAway(onAway) {
  const pos = useRef(new Animated.ValueXY()).current;
  const responder = useRef(
    PanResponder.create({
      // Only take the touch once it's clearly a drag, so the Retry / ✕
      // buttons still get plain taps.
      onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 8 || g.dy < -8,
      onPanResponderMove: (_, g) => pos.setValue({ x: g.dx, y: Math.min(g.dy, 0) }),
      onPanResponderRelease: (_, g) => {
        const up = g.dy < -SWIPE_UP;
        const side = Math.abs(g.dx) > SWIPE_SIDE;
        if (!up && !side) {
          Animated.spring(pos, { toValue: { x: 0, y: 0 }, useNativeDriver: true }).start();
          return;
        }
        const to = up ? { x: 0, y: -200 } : { x: Math.sign(g.dx) * 500, y: 0 };
        Animated.timing(pos, { toValue: to, duration: FLY_MS, useNativeDriver: true }).start(() =>
          onAway()
        );
      },
      onPanResponderTerminate: () =>
        Animated.spring(pos, { toValue: { x: 0, y: 0 }, useNativeDriver: true }).start(),
    })
  ).current;
  return { pos, panHandlers: responder.panHandlers };
}

/** What the banner says for each upload status. */
function labelFor({ status, progress, message, waiting }) {
  const more = waiting ? ` · ${waiting} more` : ''; // tapes queued behind this one
  if (status === 'uploading') return `Posting… ${Math.round(progress * 100)}%${more}`;
  if (status === 'processing') return `Finishing up…${more}`;
  return message;
}

/**
 * Instagram-style strip at the top of the app while a tape uploads: a small
 * frame from the video, "Posting… 42%" and a progress bar filling up.
 * Then "Posted!" for a few seconds, or "Couldn't post" with Retry.
 *
 * Mounted once in App.js, over every screen. Shows nothing when idle. The
 * same progress also shows in the phone's status bar (uploadNotification).
 *
 * Swipe it up or sideways to get rid of it, like a notification: while
 * uploading it just hides (the upload carries on, and a failure brings it
 * back); once done or failed, swiping closes it like the ✕.
 */
export default function UploadProgressBanner() {
  const upload = useReelUpload();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { pos, panHandlers } = useSwipeAway(swipeAwayUpload);

  // Each time the banner (re)appears, it starts back in place.
  const showing = upload.status !== 'idle' && !upload.bannerHidden;
  useEffect(() => {
    if (showing) pos.setValue({ x: 0, y: 0 });
  }, [showing, upload.status, pos]);

  // The bar slides smoothly to each new value instead of jumping.
  const fill = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(fill, {
      toValue: upload.progress,
      duration: 250,
      useNativeDriver: false, // animating width needs the JS driver
    }).start();
  }, [upload.progress, fill]);

  // "Finishing up…": the bar is full, so pulse it to show work is still going on.
  const pulse = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (upload.status !== 'processing') {
      pulse.setValue(1);
      return undefined;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 0.35, duration: 600, useNativeDriver: false }),
        Animated.timing(pulse, { toValue: 1, duration: 600, useNativeDriver: false }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [upload.status, pulse]);

  if (!showing) return null;

  const failed = upload.status === 'failed';
  const done = upload.status === 'done';
  const barColor = failed ? colors.error : done ? colors.success : colors.ink;

  return (
    <View
      pointerEvents="box-none"
      style={[styles.wrapper, { paddingTop: insets.top + 6 }]}
      accessibilityLiveRegion="polite"
    >
      <Animated.View
        {...panHandlers}
        style={[
          styles.card,
          { backgroundColor: colors.surface, borderColor: colors.divider },
          { transform: pos.getTranslateTransform() },
        ]}
      >
        <View style={styles.row}>
          {upload.thumbnailUri ? (
            <Image source={{ uri: upload.thumbnailUri }} style={styles.thumb} />
          ) : (
            <View style={[styles.thumb, { backgroundColor: colors.divider }]} />
          )}

          <Text
            style={[styles.label, { color: failed ? colors.error : colors.text }]}
            numberOfLines={1}
          >
            {labelFor(upload)}
          </Text>

          {done && <CheckCircle2 size={20} color={colors.success} />}
          {failed && (
            <>
              <Pressable onPress={retryUpload} hitSlop={10} accessibilityLabel="Retry upload">
                <RotateCw size={20} color={colors.ink} />
              </Pressable>
              <Pressable onPress={dismissUpload} hitSlop={10} accessibilityLabel="Dismiss">
                <X size={20} color={colors.textMuted} />
              </Pressable>
            </>
          )}
        </View>

        <View style={[styles.track, { backgroundColor: colors.divider }]}>
          <Animated.View
            style={[
              styles.bar,
              {
                backgroundColor: barColor,
                opacity: pulse,
                width: fill.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }),
              },
            ]}
          />
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 12,
    zIndex: 1000, // above every screen
    elevation: 1000, // Android needs elevation too
  },
  card: {
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  thumb: { width: 32, height: 44, borderRadius: 6 },
  label: { ...FONTS.semibold, flex: 1, fontSize: 14 },
  track: { height: BAR_HEIGHT },
  bar: { height: BAR_HEIGHT },
});
