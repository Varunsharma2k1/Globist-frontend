import React, { useEffect } from 'react';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import { useTheme } from '../hooks/useTheme';
import { useReducedMotion } from '../theme/apple';
import { RADIUS } from '../theme';

/**
 * A grey placeholder in the shape of what's loading, gently breathing
 * (opacity only). Holding the layout means nothing jumps when the real
 * content arrives. Reduce Motion: static.
 */
export default function Skeleton({ width, height, radius = RADIUS.md, style }) {
  const { colors } = useTheme();
  const reduceMotion = useReducedMotion();
  const o = useSharedValue(1);

  useEffect(() => {
    if (reduceMotion) return;
    o.value = withRepeat(
      withTiming(0.55, { duration: 900, easing: Easing.inOut(Easing.quad) }),
      -1,
      true
    );
  }, [o, reduceMotion]);

  const anim = useAnimatedStyle(() => ({ opacity: o.value }));
  return (
    <Animated.View
      style={[
        {
          width,
          height,
          borderRadius: radius,
          // Dark: the brighter surface, so placeholders still read on black.
          backgroundColor: colors.mode === 'dark' ? colors.surface : colors.surfaceMuted,
        },
        anim,
        style,
      ]}
    />
  );
}
