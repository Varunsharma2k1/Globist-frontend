import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Image } from 'expo-image';
import { useTheme } from '../../../../hooks/useTheme';
import { FONTS } from '../../../../theme';
import { stageColor, MAX_SCALE } from './stages';

const SIZE = 56;
const RING = 2.5;
const GAP = 2.5;
const INNER = SIZE - (RING + GAP) * 2;

const initials = (name = '') =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('') || '?';

/**
 * 56px plan photo inside a ring in the plan's stage colour. Built from
 * nested Views (ring -> background gap -> photo), no SVG needed.
 */
export default function PlanAvatar({ name, coverUrl, stage }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.ring, { borderColor: stageColor(colors, stage) }]}>
      <View style={[styles.gap, { backgroundColor: colors.background }]}>
        <View style={[styles.inner, { backgroundColor: colors.surfaceMuted }]}>
          {coverUrl ? (
            <Image
              source={coverUrl}
              style={StyleSheet.absoluteFill}
              contentFit="cover"
              transition={200}
            />
          ) : (
            <Text
              style={[styles.initials, { color: colors.heading }]}
              maxFontSizeMultiplier={MAX_SCALE}
            >
              {initials(name)}
            </Text>
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  ring: {
    width: SIZE,
    height: SIZE,
    borderRadius: SIZE / 2,
    borderWidth: RING,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gap: {
    width: SIZE - RING * 2,
    height: SIZE - RING * 2,
    borderRadius: SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inner: {
    width: INNER,
    height: INNER,
    borderRadius: INNER / 2,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  initials: { ...FONTS.semibold, fontSize: 16 },
});
