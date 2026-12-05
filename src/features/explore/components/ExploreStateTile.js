import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import PressableScale from '../../../components/PressableScale';
import { useTheme } from '../../../hooks/useTheme';
import StateShape from '../../../components/StateShape';
import { FONTS, SPACING, RADIUS } from '../../../theme';
import { compact, spotTint } from '../../regionHub/utils/hubStyle';

/**
 * One state in the Explore grid: its outline (from the India map), name, and
 * a real line underneath (tapes travellers posted there, or "Guide").
 */
/**
 * A state tile: soft card (grey in light mode, dark surface in dark mode)
 * with the dark-mode square in both themes, so the outline always glows.
 */
export default function ExploreStateTile({ state, index, onPress }) {
  const { colors } = useTheme();
  const isDark = colors.mode === 'dark';
  const tint = spotTint(index, 'dark'); // deep square, bright outline
  return (
    <PressableScale
      onPress={() => onPress(state)}
      style={[
        styles.tile,
        {
          backgroundColor: isDark ? colors.surface : colors.surfaceMuted,
          borderColor: isDark ? colors.divider : 'transparent',
        },
      ]}
      scaleTo={0.96}
      accessibilityRole="button"
      accessibilityLabel={`${state.name} guide`}
    >
      <View style={[styles.shapeWrap, { backgroundColor: tint.bg }]}>
        <StateShape code={state.code} size={52} color={tint.fg} />
      </View>
      <Text style={[styles.name, { color: colors.heading }]} numberOfLines={2}>
        {state.name}
      </Text>
      <Text style={[styles.meta, { color: colors.textMuted }]} numberOfLines={1}>
        {state.tapes ? `${compact(state.tapes)} tape${state.tapes === 1 ? '' : 's'}` : 'Guide'}
        {state.live ? '  ·  Trips live' : '  ·  Trips soon'}
      </Text>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  tile: {
    flex: 1,
    minHeight: 150,
    borderRadius: RADIUS.md,
    borderWidth: StyleSheet.hairlineWidth,
    padding: SPACING.sm + 4,
  },
  shapeWrap: {
    width: 64,
    height: 64,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.sm + 2,
  },
  name: { ...FONTS.semibold, fontSize: 15, lineHeight: 19 },
  meta: { ...FONTS.body, fontSize: 12, marginTop: 4 },
});
