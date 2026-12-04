import React, { useEffect } from 'react';
import { View, Text, Image, StyleSheet } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { FONTS } from '../theme';
import { useTheme } from '../hooks/useTheme';
import { spring, useReducedMotion } from '../theme/apple';

const LOGO = require('../../assets/images/splash-icon.png');
const SIZE = 128;
const BRAND = '#5B2A8C'; // the logo tile's purple, for the ripple
const DEEP_PURPLE = '#2A1046'; // what the screen fills with on the way into the app
const EASE = Easing.inOut(Easing.sin);

// The exit: the logo zooms in until its purple fills the screen, which then
// deepens to dark purple, and the app fades in over it.
export const SPLASH_EXIT_MS = 650;
const REDUCED_EXIT_MS = 300;

/**
 * Launch screen (2.5 s, timed by AppNavigator; Home preloads behind it):
 *   1. the TripTape tile springs in (a touch of overshoot);
 *   2. it breathes, zooming gently in and out, with a ring rippling out on each beat;
 *   3. when `ready`, it zooms in until its purple fills the screen, the screen
 *      deepens to dark purple, then onDone (the app fades in over it).
 * Reduce Motion: no zooming; it fades to purple instead.
 */
export default function SplashScreen({ ready, onDone }) {
  const { colors } = useTheme();
  const reduceMotion = useReducedMotion();
  const enter = useSharedValue(0); // 0 → 1 once, the entrance
  const pulse = useSharedValue(0); // 0 ↔ 1, the breathing
  const ring = useSharedValue(0); // 0 → 1 per beat, the ripple
  const leave = useSharedValue(0); // 0 → 1 once, the exit
  const tagline = useSharedValue(0);

  useEffect(() => {
    if (reduceMotion) {
      enter.value = withTiming(1, { duration: 200 });
      tagline.value = withTiming(1, { duration: 200 });
      return;
    }
    enter.value = withSpring(1, spring(0.62, 0.5));
    pulse.value = withDelay(
      350,
      withRepeat(withTiming(1, { duration: 600, easing: EASE }), -1, true)
    );
    ring.value = withDelay(
      250,
      withRepeat(
        withSequence(
          withTiming(1, { duration: 1100, easing: Easing.out(Easing.cubic) }),
          withTiming(0, { duration: 0 })
        ),
        -1
      )
    );
    tagline.value = withDelay(
      300,
      withTiming(1, { duration: 350, easing: Easing.out(Easing.cubic) })
    );
  }, [enter, pulse, ring, tagline, reduceMotion]);

  useEffect(() => {
    if (!ready) return;
    pulse.value = withTiming(0, { duration: 200 }); // settle the breathing before the zoom
    leave.value = withTiming(
      1,
      {
        duration: reduceMotion ? REDUCED_EXIT_MS : SPLASH_EXIT_MS,
        easing: Easing.in(Easing.cubic),
      },
      (finished) => {
        if (finished && onDone) scheduleOnRN(onDone);
      }
    );
  }, [ready, leave, pulse, reduceMotion, onDone]);

  const logoStyle = useAnimatedStyle(() => {
    const scale = reduceMotion
      ? 1
      : (0.72 + 0.28 * enter.value) * (1 + 0.05 * pulse.value) * (1 + 14 * leave.value ** 2);
    return {
      opacity: Math.min(1, enter.value * 1.6),
      transform: [{ scale }],
    };
  });
  const ringStyle = useAnimatedStyle(() => ({
    opacity: 0.3 * (1 - ring.value) * enter.value * (1 - leave.value),
    transform: [{ scale: 1 + 0.8 * ring.value }],
  }));
  // Dark purple wash over everything as the zoom finishes.
  const washStyle = useAnimatedStyle(() => ({
    opacity: reduceMotion ? leave.value : Math.min(1, Math.max(0, (leave.value - 0.35) / 0.55)),
  }));
  const taglineStyle = useAnimatedStyle(() => ({
    opacity: tagline.value * Math.max(0, 1 - leave.value * 4), // gone before the zoom takes over
    transform: [{ translateY: reduceMotion ? 0 : 8 * (1 - tagline.value) }],
  }));

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.stage}>
        <Animated.View style={[styles.ring, ringStyle]} />
        <Animated.View style={[styles.shadow, logoStyle]}>
          <Image source={LOGO} style={styles.logo} accessibilityLabel="TripTape" />
        </Animated.View>
      </View>
      <Animated.View style={taglineStyle}>
        <Text style={[styles.tagline, { color: colors.textMuted }]}>
          Real trips. Real travellers.
        </Text>
      </Animated.View>
      <Animated.View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, { backgroundColor: DEEP_PURPLE }, washStyle]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  stage: { width: SIZE, height: SIZE, alignItems: 'center', justifyContent: 'center' },
  ring: {
    position: 'absolute',
    width: SIZE,
    height: SIZE,
    borderRadius: SIZE * 0.25,
    borderWidth: 2,
    borderColor: BRAND,
  },
  shadow: {
    borderRadius: SIZE * 0.22,
    shadowColor: BRAND,
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.3,
    shadowRadius: 24,
    elevation: 10,
  },
  logo: { width: SIZE, height: SIZE },
  tagline: { ...FONTS.body, fontSize: 15, lineHeight: 20, marginTop: 28, letterSpacing: 0.2 },
});
