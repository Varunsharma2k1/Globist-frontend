import React, { useRef } from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { Image } from 'expo-image';
import { VideoView } from 'expo-video';
import { Play } from 'lucide-react-native';
import PressableScale from '../../../../components/PressableScale';
import GradientScrim from '../../../../components/GradientScrim';
import { useTheme } from '../../../../hooks/useTheme';
import { compact } from '../../../regionHub/utils/hubStyle';
import SectionTitle from './SectionTitle';
import { useTapeAutoplay } from './useTapeAutoplay';
import { PAD, T, TITLE_SCALE } from './layout';

const clock = (s) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;

/** "Tape of the day": the most-watched recent tape, playing muted while on screen. */
export default function TapeOfTheDaySection({ tape, scrollBus, onOpen, onBook, onMore }) {
  const { colors } = useTheme();
  const f = colors.feature;
  const ref = useRef(null);
  const { player, showVideo, duration } = useTapeAutoplay({
    url: tape?.hlsUrl || tape?.mediaUrl,
    viewRef: ref,
    scrollBus,
  });
  if (!tape) return null;
  const pill = [duration ? clock(duration) : null, tape.place].filter(Boolean).join(' · ');

  return (
    <View>
      <SectionTitle title="Tape of the day" />
      <PressableScale
        onPress={onOpen}
        scaleTo={0.985}
        style={[styles.card, { backgroundColor: f.placeholder }]}
        accessibilityRole="button"
        accessibilityLabel={`Play tape: ${tape.caption || tape.place}`}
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
              [0.22, 'transparent'],
              [0.5, 'transparent'],
              [0.9, f.scrim],
              [1, f.scrim],
            ]}
            style={styles.scrim}
          />
        </View>

        <View style={styles.top}>
          {pill ? (
            <Text style={[T.tag, styles.pill, { color: f.text, backgroundColor: f.onPhoto }]}>
              {pill}
            </Text>
          ) : (
            <View />
          )}
          {tape.verified ? (
            <Text
              style={[T.tag, styles.pill, { color: colors.black, backgroundColor: colors.success }]}
            >
              Verified trip
            </Text>
          ) : null}
        </View>

        <View style={[styles.play, { backgroundColor: f.button }]} pointerEvents="none">
          <Play size={28} color={f.buttonText} fill={f.buttonText} />
        </View>

        <View style={styles.bottom}>
          {tape.caption ? (
            <Text
              style={[T.bigTitle, { color: f.text }]}
              numberOfLines={2}
              maxFontSizeMultiplier={TITLE_SCALE}
            >
              {tape.caption}
            </Text>
          ) : null}
          <Text style={[T.meta, { color: f.muted }]} numberOfLines={1}>
            {[
              tape.handle ? `@${tape.handle.replace(/^@+/, '')}` : null,
              tape.likesToday ? `♥ ${compact(tape.likesToday)} today` : null,
              `${compact(tape.views)} views`,
            ]
              .filter(Boolean)
              .join(' · ')}
          </Text>
          <View style={styles.buttons}>
            {tape.tripId ? (
              <Pressable
                onPress={onBook}
                style={({ pressed }) => [
                  styles.btn,
                  styles.fill,
                  { backgroundColor: f.button },
                  pressed && styles.pressed,
                ]}
                accessibilityRole="button"
              >
                <Text style={[T.button, { color: f.buttonText }]}>Book this trip</Text>
              </Pressable>
            ) : null}
            <Pressable
              onPress={onMore}
              style={({ pressed }) => [
                styles.btn,
                styles.outline,
                { borderColor: f.line },
                !tape.tripId && styles.fill,
                pressed && styles.pressed,
              ]}
              accessibilityRole="button"
            >
              <Text style={[T.button, { color: f.text }]}>More tapes</Text>
            </Pressable>
          </View>
        </View>
      </PressableScale>
    </View>
  );
}

const styles = StyleSheet.create({
  // A touch past every edge so no photo pixel peeks out at the rounded corners.
  scrim: { position: 'absolute', top: -2, left: -2, right: -2, bottom: -2 },
  card: {
    height: 420,
    borderRadius: 28,
    overflow: 'hidden',
    padding: 16,
    marginHorizontal: PAD,
    justifyContent: 'space-between',
  },
  top: { flexDirection: 'row', justifyContent: 'space-between' },
  pill: {
    overflow: 'hidden',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 13,
    letterSpacing: 0.2,
  },
  play: {
    position: 'absolute',
    alignSelf: 'center',
    top: '50%',
    marginTop: -36,
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
    paddingLeft: 4,
  },
  bottom: { gap: 6 },
  buttons: { flexDirection: 'row', gap: 10, marginTop: 10 },
  btn: {
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18,
  },
  fill: { flex: 1 },
  outline: { borderWidth: 1.5 },
  pressed: { opacity: 0.8 },
});
