import React from 'react';
import { View, Text, FlatList, StyleSheet } from 'react-native';
import { Image } from 'expo-image';
import Svg, { Path } from 'react-native-svg';
import PressableScale from '../../../components/PressableScale';
import { useTheme } from '../../../hooks/useTheme';
import { FONTS, SPACING, RADIUS } from '../../../theme';
import { spotTint } from '../utils/hubStyle';
import { spotImageFor } from '../utils/hubImages';

const W = 148;
const H = 184;

/** Two soft ridgelines, for spots without a photo yet. */
function Ridges({ color }) {
  return (
    <Svg width={W} height={90} viewBox="0 0 148 90" style={styles.ridges}>
      <Path
        d="M0 90 L0 58 L30 30 L52 48 L84 12 L118 46 L148 28 L148 90 Z"
        fill={color}
        opacity={0.18}
      />
      <Path d="M0 90 L0 70 L38 50 L66 66 L100 40 L148 64 L148 90 Z" fill={color} opacity={0.3} />
    </Svg>
  );
}

function SpotTile({ spot, index, onPress }) {
  const { colors } = useTheme();
  const tint = spotTint(index, colors.mode);
  const image = spotImageFor(spot);
  const photo = Boolean(image);
  const fg = photo ? '#FFFFFF' : tint.fg;
  return (
    <PressableScale
      onPress={() => onPress(spot)}
      style={[styles.tile, { backgroundColor: tint.bg }]}
      accessibilityRole="button"
      accessibilityLabel={`Number ${spot.rank}: ${spot.name}`}
    >
      {photo ? (
        <>
          <Image
            source={image}
            style={StyleSheet.absoluteFill}
            contentFit="cover"
            transition={200}
          />
          <View style={styles.photoScrim} />
        </>
      ) : (
        <Ridges color={tint.fg} />
      )}
      <View style={[styles.rank, { backgroundColor: photo ? 'rgba(0,0,0,0.35)' : colors.surface }]}>
        <Text style={[styles.rankText, { color: photo ? '#FFFFFF' : tint.fg }]}>#{spot.rank}</Text>
      </View>
      <View style={styles.copy}>
        <Text style={[styles.name, { color: fg }]} numberOfLines={2}>
          {spot.name}
        </Text>
        {spot.reason ? (
          <Text style={[styles.reason, { color: fg }]} numberOfLines={2}>
            {spot.reason}
          </Text>
        ) : null}
      </View>
    </PressableScale>
  );
}

/** Horizontal rail of the region's spots, ranked by recent tape activity. */
export default function TrendingSpots({ spots, onOpen }) {
  return (
    <FlatList
      // A horizontal rail: build only what's near the screen (smoother on Android).
      initialNumToRender={4}
      windowSize={3}
      horizontal
      data={spots}
      keyExtractor={(s) => s.key}
      renderItem={({ item, index }) => <SpotTile spot={item} index={index} onPress={onOpen} />}
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.rail}
      ItemSeparatorComponent={() => <View style={{ width: 12 }} />}
      snapToInterval={W + 12}
      decelerationRate="fast"
    />
  );
}

const styles = StyleSheet.create({
  rail: { paddingHorizontal: SPACING.md + 4 },
  tile: { width: W, height: H, borderRadius: RADIUS.md, overflow: 'hidden' },
  ridges: { position: 'absolute', bottom: 0, left: 0 },
  photoScrim: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(10,6,18,0.32)' },
  rank: {
    position: 'absolute',
    top: 10,
    left: 10,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: RADIUS.pill,
  },
  rankText: { ...FONTS.heading, fontSize: 12 },
  copy: { position: 'absolute', left: 12, right: 12, bottom: 12 },
  name: { ...FONTS.heading, fontSize: 16, lineHeight: 20 },
  reason: { ...FONTS.body, fontSize: 12, lineHeight: 16, marginTop: 3, opacity: 0.85 },
});
