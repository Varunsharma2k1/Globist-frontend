import React from 'react';
import { Text, StyleSheet } from 'react-native';
import Animated, { useAnimatedStyle, withTiming, useReducedMotion } from 'react-native-reanimated';
import { Plus } from 'lucide-react-native';
import PressableScale from '../../../../components/PressableScale';
import { useTheme } from '../../../../hooks/useTheme';
import { FONTS } from '../../../../theme';
import { MAX_SCALE } from './stages';

/**
 * "New plan" button. `hidden` (a shared value, true while scrolling down)
 * slides it away; under Reduce Motion it just fades.
 */
export default function NewPlanFab({ hidden, bottom, onPress }) {
  const { colors } = useTheme();
  const reduce = useReducedMotion();
  const style = useAnimatedStyle(() => {
    const t = { duration: 200 };
    return reduce
      ? { opacity: withTiming(hidden.value ? 0 : 1, t) }
      : { transform: [{ translateY: withTiming(hidden.value ? 120 : 0, t) }] };
  });
  return (
    <Animated.View style={[styles.wrap, { bottom }, style]} pointerEvents="box-none">
      <PressableScale
        onPress={onPress}
        scaleTo={0.95}
        style={[styles.fab, { backgroundColor: colors.ink, shadowColor: colors.black }]}
        accessibilityRole="button"
        accessibilityLabel="Start a new plan"
      >
        <Plus size={18} color={colors.inkContrast} />
        <Text
          style={[styles.text, { color: colors.inkContrast }]}
          maxFontSizeMultiplier={MAX_SCALE}
        >
          New plan
        </Text>
      </PressableScale>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', right: 20 },
  fab: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 999,
    paddingHorizontal: 18,
    height: 52,
    shadowOpacity: 0.18,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  text: { ...FONTS.semibold, fontSize: 15, lineHeight: 20 },
});
