import { useEffect, useState } from 'react';
import { AccessibilityInfo, Platform } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

/**
 * App-wide Apple-style tokens: springs, press feedback, materials, type.
 * (Started as the Profile screen's local constants; promoted to the theme.)
 *
 * Springs are written as Apple's (dampingRatio, response) and converted to
 * Reanimated's physical params: stiffness = (2π / response)², damping =
 * 4π·ratio / response (mass 1).
 */
export const spring = (dampingRatio, response) => ({
  mass: 1,
  stiffness: ((2 * Math.PI) / response) ** 2,
  damping: (4 * Math.PI * dampingRatio) / response,
});

export const MOTION = {
  // Press: go down fast on touch, settle back with a critically damped spring.
  pressInScale: 0.97,
  pressInDuration: 90, // ms, ease-out
  pressOutSpring: spring(1.0, 0.3),
  // Default UI move / sheet springs.
  moveSpring: spring(1.0, 0.4),
  sheetSpring: spring(0.8, 0.3),
  // Reduced motion: opacity-only, short.
  reducedFadeDuration: 150,
  reducedPressOpacity: 0.6,
};

export const MATERIAL = {
  chromeBlurIntensity: 60, // expo-blur intensity for bars
  chromeTintLight: 'systemChromeMaterialLight',
  chromeTintDark: 'systemChromeMaterialDark',
  chromeSolidAlpha: 0.94, // fill when blur is off (Android / Reduce Transparency)
  hairlineFadeDistance: 24, // px of scroll before a bar's divider shows
};

/**
 * Line height per size (Apple's text styles). The system font (SF Pro on
 * iOS) applies its own size-specific tracking automatically, so tracking is
 * only set explicitly on Android (Roboto), and only for large text.
 */
const LEADING = {
  10: 13,
  11: 13,
  12: 16,
  13: 18,
  14: 19,
  15: 20,
  16: 21,
  17: 22,
  18: 23,
  20: 25,
  22: 28,
  24: 30,
  26: 32,
  28: 34,
  30: 36,
  32: 38,
  34: 41,
};
export const leading = (size) => LEADING[size] ?? Math.round(size * 1.2);
export const tracking = (size) =>
  Platform.OS === 'android' && size >= 20 ? -Math.round(size * 0.012 * 100) / 100 : 0;
export const type = (size) => ({
  fontSize: size,
  lineHeight: leading(size),
  letterSpacing: tracking(size),
});

export const TYPE = {
  largeTitle: type(30),
  title: type(22),
  sectionTitle: type(20),
  headline: type(16),
  body: type(15),
  subhead: type(13),
  caption: type(12),
};

/** Live Reduce Transparency setting (iOS only; Android reports false). */
export function useReducedTransparency() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    if (Platform.OS !== 'ios') return undefined;
    let alive = true;
    AccessibilityInfo.isReduceTransparencyEnabled().then((v) => alive && setReduced(v));
    const sub = AccessibilityInfo.addEventListener('reduceTransparencyChanged', setReduced);
    return () => {
      alive = false;
      sub?.remove?.();
    };
  }, []);
  return reduced;
}

export { useReducedMotion };
