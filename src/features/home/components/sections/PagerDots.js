import React, { useEffect } from 'react';
import { View, StyleSheet } from 'react-native';
import Animated, { useSharedValue, useAnimatedStyle, withTiming } from 'react-native-reanimated';
import { useTheme } from '../../../../hooks/useTheme';
import { useReducedMotion } from '../../../../theme/apple';

const DOT = 5;
const ACTIVE_W = 16;

/** Page dots: the active one stretches into a pill. Hidden from screen readers. */
export default function PagerDots({ count, index, style }) {
  if (count < 2) return null;
  return (
    <View
      style={[styles.row, style]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {Array.from({ length: count }, (_, i) => (
        <Dot key={i} active={i === index} />
      ))}
    </View>
  );
}

function Dot({ active }) {
  const { colors } = useTheme();
  const reduce = useReducedMotion();
  const w = useSharedValue(active ? ACTIVE_W : DOT);
  useEffect(() => {
    const to = active ? ACTIVE_W : DOT;
    w.value = reduce ? to : withTiming(to, { duration: 200 });
  }, [active, reduce, w]);
  const anim = useAnimatedStyle(() => ({ width: w.value }));
  return (
    <Animated.View
      style={[
        styles.dot,
        { backgroundColor: active ? colors.home.dotActive : colors.home.dot },
        anim,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 5 },
  dot: { height: DOT, borderRadius: DOT / 2 },
});
