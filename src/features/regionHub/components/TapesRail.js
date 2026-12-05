import React from 'react';
import { View, Text, FlatList, StyleSheet } from 'react-native';
import { Image } from 'expo-image';
import { Play } from 'lucide-react-native';
import PressableScale from '../../../components/PressableScale';
import { useTheme } from '../../../hooks/useTheme';
import { FONTS, SPACING, RADIUS } from '../../../theme';
import { compact } from '../utils/hubStyle';
import GradientScrim from '../../../components/GradientScrim';

const W = 124;
const H = Math.round((W * 16) / 9);

/** One 9:16 tape card: thumbnail, views, place. Thumbnails only (no players in a rail). */
export function TapeCard({ tape, onPress, width = W }) {
  const { colors } = useTheme();
  const height = Math.round((width * 16) / 9);
  return (
    <PressableScale
      onPress={onPress}
      style={[styles.card, { width, height, backgroundColor: colors.surfaceMuted }]}
      accessibilityRole="button"
      accessibilityLabel={`Tape from ${tape.location || 'here'}`}
    >
      {tape.thumbnailUrl ? (
        <Image
          source={tape.thumbnailUrl}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          transition={200}
          recyclingKey={String(tape._id)}
        />
      ) : null}
      <GradientScrim stops={FADE} style={styles.scrim} />
      <View style={styles.views}>
        <Play size={11} color="#FFFFFF" fill="#FFFFFF" />
        <Text style={styles.viewsText}>{compact(tape.views)}</Text>
      </View>
      <Text style={styles.place} numberOfLines={1}>
        {tape.location}
      </Text>
    </PressableScale>
  );
}

/** "Tapes from <region>": a rail that opens the full-screen viewer. */
export default function TapesRail({ tapes, onOpen }) {
  return (
    <FlatList
      horizontal
      data={tapes}
      keyExtractor={(t) => String(t._id)}
      renderItem={({ item, index }) => <TapeCard tape={item} onPress={() => onOpen(index)} />}
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.rail}
      ItemSeparatorComponent={() => <View style={{ width: 10 }} />}
      initialNumToRender={4}
      windowSize={3}
    />
  );
}

export const TAPE_HEIGHT = H;

const FADE = [
  [0, 'rgba(0,0,0,0)'],
  [1, 'rgba(0,0,0,0.5)'],
];

const styles = StyleSheet.create({
  rail: { paddingHorizontal: SPACING.md + 4 },
  card: { borderRadius: RADIUS.md - 4, overflow: 'hidden' },
  scrim: { top: '45%' },
  views: {
    position: 'absolute',
    top: 8,
    left: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: 'rgba(0,0,0,0.35)',
    borderRadius: RADIUS.pill,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  viewsText: { ...FONTS.semibold, fontSize: 11, color: '#FFFFFF' },
  place: {
    position: 'absolute',
    left: 9,
    right: 9,
    bottom: 9,
    ...FONTS.semibold,
    fontSize: 12,
    color: '#FFFFFF',
  },
});
