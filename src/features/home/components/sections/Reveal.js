import React, { useEffect, useRef } from 'react';
import { View, useWindowDimensions } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import { useReducedMotion } from '../../../../theme/apple';

/**
 * Fades a section up gently the first time it scrolls into view (once only).
 * `scrollBus` is Home's Set of scroll listeners. Reduce Motion: shown as is.
 */
export default function Reveal({ scrollBus, children }) {
  const reduce = useReducedMotion();
  const { height } = useWindowDimensions();
  const ref = useRef(null);
  const shown = useRef(reduce);
  const p = useSharedValue(reduce ? 1 : 0);

  useEffect(() => {
    if (shown.current) return undefined;
    const check = () => {
      ref.current?.measureInWindow((x, y, w, h) => {
        if (shown.current || !h) return;
        if (y < height * 0.92) {
          shown.current = true;
          p.value = withTiming(1, { duration: 520, easing: Easing.out(Easing.cubic) });
          scrollBus?.delete(check);
        }
      });
    };
    const first = setTimeout(check, 250);
    scrollBus?.add(check);
    return () => {
      clearTimeout(first);
      scrollBus?.delete(check);
    };
  }, [scrollBus, height, p]);

  const style = useAnimatedStyle(() => ({
    opacity: p.value,
    transform: [{ translateY: (1 - p.value) * 18 }],
  }));
  return (
    <View ref={ref} collapsable={false}>
      <Animated.View style={style}>{children}</Animated.View>
    </View>
  );
}
