import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Image } from 'expo-image';
import Animated, { FadeIn } from 'react-native-reanimated';
import PressableScale from '../../../../components/PressableScale';
import { useTheme } from '../../../../hooks/useTheme';
import { FONTS } from '../../../../theme';
import { T, TITLE_SCALE } from './layout';

const H = 54;
const PHOTO = 36;
const H_SM = 46;
const PHOTO_SM = 32;

/**
 * One Question-of-the-day option as a pill: round photo, name, and after
 * voting the % fading in. Gold (the brand accent) only on your pick; the
 * others dim. After voting, a tap opens the discussion.
 */
export default function VoteChip({ option, voted, mine, pct, onPress, style, compact }) {
  const { colors } = useTheme();
  const h = colors.home;
  const label = voted
    ? `${option.name}, ${pct} percent${mine ? ', your pick' : ''}. Open the discussion`
    : `Vote ${option.name}`;

  return (
    <PressableScale
      onPress={onPress}
      scaleTo={0.97}
      style={[
        styles.chip,
        compact && styles.chipSm,
        {
          borderColor: mine ? colors.accent : h.chipBorder,
          backgroundColor: mine ? colors.accentSoft : h.chipBg,
          opacity: voted && !mine ? 0.55 : 1,
        },
        style,
      ]}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      <View
        style={[
          styles.photo,
          compact && styles.photoSm,
          { backgroundColor: colors.feature.placeholder },
        ]}
      >
        {option.image ? (
          <Image
            source={option.image}
            style={StyleSheet.absoluteFill}
            contentFit="cover"
            transition={200}
          />
        ) : null}
      </View>
      <Text
        style={[T.tileTitle, styles.name, compact && styles.nameSm, { color: colors.heading }]}
        numberOfLines={1}
        maxFontSizeMultiplier={TITLE_SCALE}
      >
        {option.name}
      </Text>
      {voted ? (
        <Animated.Text
          entering={FadeIn.duration(250)}
          style={[styles.pct, { color: mine ? colors.accent : h.pctIdle }]}
          maxFontSizeMultiplier={TITLE_SCALE}
        >
          {pct}%
        </Animated.Text>
      ) : null}
    </PressableScale>
  );
}

/** Whole percents that add up to 100 (largest remainder). */
export function roundedPercents(fracs) {
  const raw = fracs.map((x) => x * 100);
  const out = raw.map(Math.floor);
  let left = 100 - out.reduce((a, b) => a + b, 0);
  raw
    .map((x, i) => [x - Math.floor(x), i])
    .sort((a, b) => b[0] - a[0])
    .forEach(([, i]) => {
      if (left-- > 0) out[i] += 1;
    });
  return out;
}

const styles = StyleSheet.create({
  chip: {
    height: H,
    borderRadius: H / 2,
    borderWidth: 1.5,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingLeft: 8,
    paddingRight: 16,
  },
  photo: { width: PHOTO, height: PHOTO, borderRadius: PHOTO / 2, overflow: 'hidden' },
  name: { flex: 1 },
  // compact (Explore): a slimmer pill so the page below stays in view
  chipSm: { height: H_SM, borderRadius: H_SM / 2, gap: 9, paddingLeft: 7, paddingRight: 14 },
  photoSm: { width: PHOTO_SM, height: PHOTO_SM, borderRadius: PHOTO_SM / 2 },
  nameSm: { fontSize: 15, lineHeight: 19 },
  pct: { ...FONTS.display, fontSize: 14, lineHeight: 18 },
});
