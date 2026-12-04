import React, { useState } from 'react';
import { Pressable } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import { MOTION, useReducedMotion } from '../theme/apple';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

/**
 * Pressable with instant feedback on touch-down (scale, optional highlight),
 * released with a critically damped spring from the live value, so rapid
 * taps never jump. Reduce Motion: no scale, just a quick opacity dip.
 *
 * - `scaleTo` (or `scale`): pressed scale; 1 = no scale (list rows).
 * - `highlightColor`: row-style background while held (iOS lists).
 * - `containerStyle`: kept for older callers; merged before `style`.
 * `style` must be a plain style (not a function).
 */
export default function PressableScale({
  style,
  containerStyle,
  highlightColor,
  scaleTo,
  scale,
  onPressIn,
  onPressOut,
  children,
  ...rest
}) {
  const target = scaleTo ?? scale ?? MOTION.pressInScale;
  const reduceMotion = useReducedMotion();
  const p = useSharedValue(0); // 0 = rest, 1 = pressed
  const [pressed, setPressed] = useState(false);

  const animatedStyle = useAnimatedStyle(() => {
    if (reduceMotion) {
      return { opacity: 1 - p.value * (1 - MOTION.reducedPressOpacity) };
    }
    return { transform: [{ scale: 1 - p.value * (1 - target) }] };
  });

  const handleIn = (e) => {
    p.value = reduceMotion
      ? withTiming(1, { duration: 0 })
      : withTiming(1, { duration: MOTION.pressInDuration, easing: Easing.out(Easing.quad) });
    if (highlightColor) setPressed(true);
    onPressIn?.(e);
  };
  const handleOut = (e) => {
    p.value = reduceMotion
      ? withTiming(0, { duration: MOTION.reducedFadeDuration })
      : withSpring(0, MOTION.pressOutSpring);
    if (highlightColor) setPressed(false);
    onPressOut?.(e);
  };

  return (
    <AnimatedPressable
      {...rest}
      unstable_pressDelay={0}
      onPressIn={handleIn}
      onPressOut={handleOut}
      style={[
        containerStyle,
        style,
        pressed && highlightColor ? { backgroundColor: highlightColor } : null,
        animatedStyle,
      ]}
    >
      {children}
    </AnimatedPressable>
  );
}
