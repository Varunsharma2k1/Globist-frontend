import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Image } from 'expo-image';
import PressableScale from '../../../components/PressableScale';
import { FONTS, SPACING, RADIUS } from '../../../theme';
import { TYPE } from '../../../theme/typography';
import { heroImageFor } from '../../regionHub/utils/hubImages';
import { compact } from '../../regionHub/utils/hubStyle';

/**
 * A region where trips are live: a tall photo card (bundled image, so it
 * paints instantly) with the state name and a "Trips live" chip.
 */
export default function ExploreLiveCard({ state, onPress }) {
  const hero = heroImageFor({ key: state.key });
  return (
    <PressableScale
      onPress={() => onPress(state)}
      style={styles.card}
      scaleTo={0.97}
      accessibilityRole="button"
      accessibilityLabel={`${state.name}, trips live`}
    >
      {hero ? (
        <Image
          source={hero.source}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          transition={150}
          cachePolicy="memory-disk"
        />
      ) : null}
      <View style={styles.scrim} />
      <View style={styles.chip}>
        <View style={styles.dot} />
        <Text style={styles.chipText}>Trips live</Text>
      </View>
      <View>
        <Text
          style={[TYPE.hero, styles.name]}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.6}
        >
          {state.name}
        </Text>
        <Text style={styles.meta}>
          {state.tapes ? `${compact(state.tapes)} tapes · ` : ''}Guide, trips, operators
        </Text>
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    height: 236,
    borderRadius: RADIUS.lg,
    overflow: 'hidden',
    padding: SPACING.md,
    justifyContent: 'flex-end',
    backgroundColor: '#2B2238',
  },
  scrim: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(12,8,20,0.34)' },
  chip: {
    position: 'absolute',
    top: SPACING.sm + 2,
    left: SPACING.sm + 2,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
    backgroundColor: 'rgba(255,255,255,0.18)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.35)',
  },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#5BE49B' },
  chipText: { ...FONTS.semibold, fontSize: 12, color: '#FFFFFF' },
  name: { color: '#FFFFFF', fontSize: 22, lineHeight: 27 },
  meta: { ...FONTS.body, fontSize: 12, color: 'rgba(255,255,255,0.85)', marginTop: 4 },
});
