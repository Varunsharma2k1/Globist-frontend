import React from 'react';
import { Text, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowRight } from 'lucide-react-native';
import Animated, { FadeInDown, ReduceMotion } from 'react-native-reanimated';
import PressableScale from '../../../components/PressableScale';
import { useTheme } from '../../../hooks/useTheme';
import { FONTS, SPACING, RADIUS, buildShadow } from '../../../theme';

const ENTER = FadeInDown.duration(320).delay(250).reduceMotion(ReduceMotion.System);

/** Sticky "Plan a <region> trip →" pill floating above the home indicator. */
export default function PlanCTA({ regionName, onPress }) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <Animated.View
      entering={ENTER}
      style={[styles.wrap, { paddingBottom: Math.max(insets.bottom, SPACING.md) }]}
      pointerEvents="box-none"
    >
      <PressableScale
        onPress={onPress}
        style={[styles.button, { backgroundColor: colors.ink }, buildShadow(colors)]}
        accessibilityRole="button"
        accessibilityLabel={`Plan a ${regionName} trip`}
      >
        <Text style={[styles.text, { color: colors.inkContrast }]} numberOfLines={1}>
          Plan a {regionName} trip
        </Text>
        <ArrowRight size={18} color={colors.inkContrast} strokeWidth={2.4} />
      </PressableScale>
    </Animated.View>
  );
}

export const PLAN_CTA_SPACE = 96; // scroll padding so the last section clears the pill

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: SPACING.md + 4 },
  button: {
    height: 54,
    borderRadius: RADIUS.pill,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  text: { ...FONTS.semibold, fontSize: 16 },
});
