import React, { useEffect, useRef } from 'react';
import { Animated, Text, StyleSheet, View } from 'react-native';
import { Check } from 'lucide-react-native';
import { FONTS, SPACING } from '../../../theme';

const FADE_IN_MS = 120;
const HOLD_MS = 900;
const FADE_OUT_MS = 220;

/**
 * Small "Sent" / "Link copied" pill, Instagram-style: pops in near the
 * bottom of the tape, then quickly fades away. Nothing to tap.
 *
 *   <ShareToast toast={{ text: 'Sent', id: 3 }} />
 *
 * A new `id` replays it (so "Sent" twice in a row shows twice).
 */
export default function ShareToast({ toast }) {
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!toast) return undefined;
    opacity.setValue(0);
    const run = Animated.sequence([
      Animated.timing(opacity, { toValue: 1, duration: FADE_IN_MS, useNativeDriver: true }),
      Animated.delay(HOLD_MS),
      Animated.timing(opacity, { toValue: 0, duration: FADE_OUT_MS, useNativeDriver: true }),
    ]);
    run.start();
    return () => run.stop();
  }, [toast, opacity]);

  if (!toast) return null;
  const lift = opacity.interpolate({ inputRange: [0, 1], outputRange: [8, 0] });

  return (
    <View style={styles.wrap} pointerEvents="none">
      <Animated.View style={[styles.pill, { opacity, transform: [{ translateY: lift }] }]}>
        <Check size={16} color="#FFFFFF" strokeWidth={3} />
        <Text style={styles.text}>{toast.text}</Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, bottom: 140, alignItems: 'center' },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: SPACING.md,
    paddingVertical: 10,
    borderRadius: 999,
    backgroundColor: 'rgba(38,38,38,0.95)',
  },
  text: { ...FONTS.semibold, fontSize: 14, color: '#FFFFFF' },
});
