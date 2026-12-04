import React from 'react';
import Animated, { FadeIn as Enter, ReduceMotion } from 'react-native-reanimated';

/**
 * Content that arrives after loading fades in (and settles up 6pt) instead
 * of popping. Opacity + transform only, on the UI thread. Follows the
 * system Reduce Motion setting (then it just appears).
 */
const ENTER = Enter.duration(240)
  .withInitialValues({ opacity: 0, transform: [{ translateY: 6 }] })
  .reduceMotion(ReduceMotion.System);

export default function FadeIn({ style, children, delay = 0 }) {
  return (
    <Animated.View entering={delay ? ENTER.delay(delay) : ENTER} style={style}>
      {children}
    </Animated.View>
  );
}
