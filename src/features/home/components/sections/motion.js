import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  withSequence,
  withDelay,
  Easing,
} from 'react-native-reanimated';
import { useReducedMotion } from '../../../../theme/apple';

/**
 * Home's only motion, kept small: a live dot that breathes, chat typing dots,
 * and numbers that count up once. All sit still with Reduce Motion on.
 */

/** A small dot with a soft ring pulsing out of it ("live"). */
export function LiveDot({ color, size = 7 }) {
  const reduce = useReducedMotion();
  const t = useSharedValue(0);
  useEffect(() => {
    if (!reduce)
      t.value = withRepeat(withTiming(1, { duration: 1500, easing: Easing.out(Easing.quad) }), -1);
  }, [reduce, t]);
  const ring = useAnimatedStyle(() => ({
    opacity: 0.6 * (1 - t.value),
    transform: [{ scale: 1 + t.value * 1.6 }],
  }));
  const box = { width: size, height: size, borderRadius: size / 2 };
  return (
    <View style={box}>
      <Animated.View style={[StyleSheet.absoluteFill, box, { backgroundColor: color }, ring]} />
      <View style={[box, { backgroundColor: color }]} />
    </View>
  );
}

/** Three dots bouncing in turn, like someone typing. */
export function TypingDots({ color }) {
  return (
    <View style={styles.dots}>
      {[0, 1, 2].map((n) => (
        <Dot key={n} delay={n * 160} color={color} />
      ))}
    </View>
  );
}

function Dot({ delay, color }) {
  const reduce = useReducedMotion();
  const y = useSharedValue(0);
  useEffect(() => {
    if (reduce) return;
    y.value = withDelay(
      delay,
      withRepeat(
        withSequence(
          withTiming(-3, { duration: 260 }),
          withTiming(0, { duration: 260 }),
          withTiming(0, { duration: 420 })
        ),
        -1
      )
    );
  }, [reduce, delay, y]);
  const s = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }));
  return <Animated.View style={[styles.dot, { backgroundColor: color }, s]} />;
}

/** Counts from 0 up to `value` once (~0.8 s), e.g. "4 spots · 5 tapes". */
export function useCountUp(value) {
  const reduce = useReducedMotion();
  const [n, setN] = useState(reduce ? value : 0);
  useEffect(() => {
    if (reduce || !value) {
      setN(value || 0);
      return undefined;
    }
    let step = 0;
    const steps = 16;
    const id = setInterval(() => {
      step += 1;
      setN(Math.round((value * step) / steps));
      if (step >= steps) clearInterval(id);
    }, 50);
    return () => clearInterval(id);
  }, [reduce, value]);
  return n;
}

/** Text wrapper for a counted number. */
export function CountUp({ value, format = String, style }) {
  const n = useCountUp(value);
  return <Text style={style}>{format(n)}</Text>;
}

const styles = StyleSheet.create({
  dots: { flexDirection: 'row', gap: 4, alignItems: 'center', height: 10 },
  dot: { width: 6, height: 6, borderRadius: 3 },
});
