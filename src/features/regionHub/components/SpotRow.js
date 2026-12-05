import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Image } from 'expo-image';
import { ChevronRight } from 'lucide-react-native';
import PressableScale from '../../../components/PressableScale';
import { useTheme } from '../../../hooks/useTheme';
import { FONTS, SPACING, RADIUS } from '../../../theme';
import { spotTint } from '../utils/hubStyle';
import { spotImageFor } from '../utils/hubImages';

/** A ranked spot as a list row (See all > Trending spots). */
export default function SpotRow({ spot, index, onPress }) {
  const { colors } = useTheme();
  const tint = spotTint(index, colors.mode);
  return (
    <PressableScale onPress={onPress} style={styles.row} scaleTo={0.985} accessibilityRole="button">
      <View style={[styles.thumb, { backgroundColor: tint.bg }]}>
        {spotImageFor(spot) ? (
          <Image source={spotImageFor(spot)} style={StyleSheet.absoluteFill} contentFit="cover" />
        ) : (
          <Text style={[styles.rank, { color: tint.fg }]}>#{spot.rank}</Text>
        )}
      </View>
      <View style={styles.copy}>
        <Text style={[styles.name, { color: colors.text }]}>{spot.name}</Text>
        {spot.reason ? (
          <Text style={[styles.meta, { color: colors.textMuted }]} numberOfLines={2}>
            {spot.reason}
          </Text>
        ) : null}
      </View>
      <ChevronRight size={16} color={colors.textMuted} />
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  thumb: {
    width: 60,
    height: 60,
    borderRadius: RADIUS.sm + 4,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  rank: { ...FONTS.heading, fontSize: 18 },
  copy: { flex: 1, marginHorizontal: SPACING.md - 2 },
  name: { ...FONTS.semibold, fontSize: 16 },
  meta: { ...FONTS.body, fontSize: 13, marginTop: 2 },
});
