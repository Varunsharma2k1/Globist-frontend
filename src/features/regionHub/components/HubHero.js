import React from 'react';
import { View, Text, StyleSheet, useWindowDimensions } from 'react-native';
import { Image } from 'expo-image';
import Animated, { interpolate, useAnimatedStyle, Extrapolation } from 'react-native-reanimated';
import { TYPE } from '../../../theme/typography';
import { FONTS, SPACING, RADIUS } from '../../../theme';
import { compact } from '../utils/hubStyle';
import { heroImageFor } from '../utils/hubImages';
import StateShape from '../../../components/StateShape';
import GradientScrim from '../../../components/GradientScrim';

/**
 * Full-bleed hero: one real photo of the region (bundled, so it shows
 * instantly with no network and no video decoding), a slow parallax, and a
 * soft scrim so the title reads on any part of the photo. States without a
 * photo show their outline from the India map instead.
 */
export default function HubHero({ hub, scrollY, height }) {
  const { stats, season, region } = hub;
  const hero = heroImageFor(region);
  const { width } = useWindowDimensions();
  const shapeSize = Math.round(Math.min(width * 0.78, height * 0.7));

  const media = useAnimatedStyle(() => ({
    transform: [
      {
        translateY: interpolate(
          scrollY.value,
          [-height, 0, height],
          [-height / 2, 0, height * 0.4]
        ),
      },
      { scale: interpolate(scrollY.value, [-height, 0], [2, 1], Extrapolation.CLAMP) },
    ],
  }));
  const text = useAnimatedStyle(() => ({
    opacity: interpolate(scrollY.value, [0, height * 0.45], [1, 0], Extrapolation.CLAMP),
    transform: [
      { translateY: interpolate(scrollY.value, [0, height], [0, -24], Extrapolation.CLAMP) },
    ],
  }));

  const statLine = [
    stats.spots ? `${stats.spots} spots` : null,
    stats.tapesThisWeek ? `${compact(stats.tapesThisWeek)} tapes this week` : null,
    stats.communities ? `${stats.communities} communities` : null,
  ].filter(Boolean);

  return (
    <View style={[styles.wrap, { height }]}>
      <Animated.View style={[StyleSheet.absoluteFill, media]}>
        {hero ? (
          <Image
            source={hero.source}
            style={StyleSheet.absoluteFill}
            contentFit="cover"
            transition={200}
            cachePolicy="memory-disk"
            accessibilityLabel={`${region.name} mountains`}
          />
        ) : (
          // No photo for this state yet: its outline from the India map.
          <View style={[styles.shape, { top: height * 0.08 }]}>
            <StateShape
              code={region.stateCode}
              size={shapeSize}
              color="rgba(255,255,255,0.07)"
              strokeColor="rgba(255,255,255,0.35)"
            />
          </View>
        )}
      </Animated.View>
      {/* One smooth fade: light at the top (status bar + buttons), clear in
          the middle, deep at the bottom where the title sits. */}
      <GradientScrim stops={SCRIM} />
      <Animated.View style={[styles.copy, text]} pointerEvents="none">
        {season ? (
          <View style={styles.chip}>
            <Text style={styles.chipText}>
              {season.icon ? `${season.icon}  ` : ''}
              {season.label}
            </Text>
          </View>
        ) : null}
        <Text style={[TYPE.hero, styles.title]} numberOfLines={2} accessibilityRole="header">
          {region.name}
        </Text>
        {region.tagline ? <Text style={styles.tagline}>{region.tagline}</Text> : null}
        {statLine.length ? <Text style={styles.stats}>{statLine.join('  ·  ')}</Text> : null}
      </Animated.View>
    </View>
  );
}

// Bright photos (snow, sky, sand) need a deep base for white text: the fade
// starts above the middle and is near-solid behind the title and stats.
const SCRIM = [
  [0, 'rgba(10,6,18,0.5)'],
  [0.18, 'rgba(10,6,18,0.15)'],
  [0.36, 'rgba(10,6,18,0.08)'],
  [0.56, 'rgba(10,6,18,0.45)'],
  [0.78, 'rgba(10,6,18,0.78)'],
  [1, 'rgba(10,6,18,0.92)'],
];
const SHADOW = {
  textShadowColor: 'rgba(0,0,0,0.45)',
  textShadowOffset: { width: 0, height: 1 },
  textShadowRadius: 6,
};

const styles = StyleSheet.create({
  wrap: { overflow: 'hidden', backgroundColor: '#2B2238' },
  shape: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  copy: {
    position: 'absolute',
    left: SPACING.md + 4,
    right: SPACING.md + 4,
    bottom: SPACING.lg + 6,
  },
  chip: {
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
    backgroundColor: 'rgba(10,6,18,0.55)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.28)',
    marginBottom: SPACING.sm + 2,
  },
  chipText: { ...FONTS.semibold, fontSize: 13, color: '#FFFFFF' },
  title: { color: '#FFFFFF', fontSize: 38, lineHeight: 44, ...SHADOW },
  tagline: {
    ...FONTS.body,
    fontSize: 15,
    color: 'rgba(255,255,255,0.92)',
    marginTop: 4,
    ...SHADOW,
  },
  stats: {
    ...FONTS.semibold,
    fontSize: 13,
    color: 'rgba(255,255,255,0.85)',
    marginTop: SPACING.sm,
    ...SHADOW,
  },
});
