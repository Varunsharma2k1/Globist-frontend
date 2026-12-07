import React, { useEffect, useRef } from 'react';
import { Animated, View, Text, Image, Pressable, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CheckCircle2, RotateCw, X } from 'lucide-react-native';
import { useTheme } from '../../../hooks/useTheme';
import { FONTS } from '../../../theme';
import { useReelUpload, retryUpload, dismissUpload } from '../uploadQueue';

const BAR_HEIGHT = 3;

/** What the banner says for each upload status. */
function labelFor({ status, progress, message }) {
  if (status === 'uploading') return `Posting… ${Math.round(progress * 100)}%`;
  if (status === 'processing') return 'Finishing up…';
  return message;
}

/**
 * Instagram-style strip at the top of the app while a tape uploads: a small
 * frame from the video, "Posting… 42%" and a progress bar filling up.
 * Then "Posted!" for a few seconds, or "Couldn't post" with Retry.
 *
 * Mounted once in App.js, over every screen. Shows nothing when idle.
 */
export default function UploadProgressBanner() {
  const upload = useReelUpload();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();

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

  if (upload.status === 'idle') return null;

  const failed = upload.status === 'failed';
  const done = upload.status === 'done';
  const barColor = failed ? colors.error : done ? colors.success : colors.ink;

  return (
    <View
      pointerEvents="box-none"
      style={[styles.wrapper, { paddingTop: insets.top + 6 }]}
      accessibilityLiveRegion="polite"
    >
      <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.divider }]}>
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
      </View>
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
