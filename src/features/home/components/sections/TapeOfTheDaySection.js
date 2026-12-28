import React, { useEffect, useRef } from 'react';
import { View, Text, Pressable, Animated, Easing, StyleSheet } from 'react-native';
import { Image } from 'expo-image';
import { VideoView } from 'expo-video';
import { Volume2, VolumeX } from 'lucide-react-native';
import PressableScale from '../../../../components/PressableScale';
import GradientScrim from '../../../../components/GradientScrim';
import { useTheme } from '../../../../hooks/useTheme';
import { FONTS } from '../../../../theme';
import SectionTitle from './SectionTitle';
import { useTapeAutoplay } from './useTapeAutoplay';
import { PAD, T, TITLE_SCALE } from './layout';

const SPEAKER = 36;

/**
 * "Tape of the day": the most-watched recent tape, playing muted while on
 * screen. Speaker top right (sound on/off, starts off), caption and
 * place · @handle bottom left, the preview's real progress along the bottom.
 * Tapping anywhere else opens the tape (its Book bar lives there).
 */
export default function TapeOfTheDaySection({ tape, scrollBus, onOpen }) {
  const { colors } = useTheme();
  const f = colors.feature;
  const ref = useRef(null);
  const { player, showVideo, muted, toggleMute, onProgress } = useTapeAutoplay({
    url: tape?.hlsUrl || tape?.mediaUrl,
    viewRef: ref,
    scrollBus,
  });
  if (!tape) return null;
  const handle = tape.handle ? `@${tape.handle.replace(/^@+/, '')}` : null;
  const meta = [tape.place, handle].filter(Boolean).join(' · ');

  return (
    <View>
      <SectionTitle title="Tape of the day" />
      <PressableScale
        onPress={onOpen}
        scaleTo={0.985}
        style={[styles.card, { backgroundColor: f.placeholder }]}
        accessibilityRole="button"
        accessibilityLabel={`Play tape: ${tape.caption || tape.place || 'Tape of the day'}`}
      >
        {/*
          pointerEvents="none": the playing video is a native view that grabs
          taps for itself, so once the muted preview started, tapping the card
          did nothing and the tape never opened. With this, a tap anywhere on
          the picture reaches the card and opens the tape.
        */}
        <View ref={ref} collapsable={false} style={StyleSheet.absoluteFill} pointerEvents="none">
          {tape.thumbnailUrl ? (
            <Image
              transition={200}
              source={{ uri: tape.thumbnailUrl }}
              style={StyleSheet.absoluteFill}
              contentFit="cover"
              cachePolicy="memory-disk"
            />
          ) : null}
          {showVideo ? (
            <VideoView
              player={player}
              style={StyleSheet.absoluteFill}
              contentFit="cover"
              nativeControls={false}
            />
          ) : null}
          <GradientScrim
            stops={[
              [0, f.onPhoto],
              [0.25, 'transparent'],
              [0.45, 'transparent'],
              [0.9, f.scrim],
              [1, f.scrim],
            ]}
            style={styles.scrim}
          />
        </View>

        {showVideo ? (
          <Pressable
            onPress={toggleMute}
            hitSlop={(44 - SPEAKER) / 2}
            style={({ pressed }) => [
              styles.speaker,
              { backgroundColor: f.onPhoto },
              pressed && styles.pressed,
            ]}
            accessibilityRole="button"
            accessibilityLabel={muted ? 'Turn sound on' : 'Turn sound off'}
          >
            {muted ? (
              <VolumeX size={18} color={f.text} strokeWidth={2.2} />
            ) : (
              <Volume2 size={18} color={f.text} strokeWidth={2.2} />
            )}
          </Pressable>
        ) : null}

        <View style={styles.bottom} pointerEvents="none">
          {tape.caption ? (
            <Text
              style={[styles.caption, { color: f.text }]}
              numberOfLines={1}
              maxFontSizeMultiplier={TITLE_SCALE}
            >
              {tape.caption}
            </Text>
          ) : null}
          {meta ? (
            <Text style={[T.meta, { color: f.muted }]} numberOfLines={1}>
              {meta}
            </Text>
          ) : null}
          <ProgressBar onProgress={showVideo ? onProgress : null} />
        </View>
      </PressableScale>
    </View>
  );
}

/**
 * Thin white bar: the preview's real progress (4 readings a second, glided
 * between). A plain width in % so it always draws, whatever the layout.
 */
function ProgressBar({ onProgress }) {
  const p = useRef(new Animated.Value(0)).current;
  const last = useRef(0);
  useEffect(() => {
    if (!onProgress) {
      p.setValue(0);
      last.current = 0;
      return undefined;
    }
    return onProgress((v) => {
      p.stopAnimation();
      if (v < last.current)
        p.setValue(v); // looped back to the start: jump, don't sweep back
      else {
        Animated.timing(p, {
          toValue: v,
          duration: 250,
          easing: Easing.linear,
          useNativeDriver: false, // width can't use the native driver
        }).start();
      }
      last.current = v;
    });
  }, [onProgress, p]);
  const width = p.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] });
  return (
    <View style={styles.track}>
      <Animated.View style={[styles.fill, { width }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  // A touch past every edge so no photo pixel peeks out at the rounded corners.
  scrim: { position: 'absolute', top: -2, left: -2, right: -2, bottom: -2 },
  card: {
    height: 250,
    borderRadius: 24,
    overflow: 'hidden',
    padding: 16,
    marginHorizontal: PAD,
    justifyContent: 'flex-end',
  },
  speaker: {
    position: 'absolute',
    top: 14,
    right: 14,
    width: SPEAKER,
    height: SPEAKER,
    borderRadius: SPEAKER / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { opacity: 0.75 },
  bottom: { gap: 3 },
  caption: { ...FONTS.semibold, fontSize: 16, lineHeight: 21 },
  track: {
    height: 3,
    borderRadius: 1.5,
    marginTop: 10,
    overflow: 'hidden',
    backgroundColor: 'rgba(255,255,255,0.28)',
  },
  fill: { height: 3, borderRadius: 1.5, backgroundColor: '#FFFFFF' },
});
