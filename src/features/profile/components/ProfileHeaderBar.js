import React from 'react';
import { View, Text, Platform, StyleSheet } from 'react-native';
import { BlurView } from 'expo-blur';
import Animated, { interpolate, useAnimatedStyle, Extrapolation } from 'react-native-reanimated';
import { Settings } from 'lucide-react-native';
import { useTheme } from '../../../hooks/useTheme';
import { SPACING, FONTS } from '../../../theme';
import { useTopInset } from '../../../hooks/useTopInset';
import ProfilePressable from './ProfilePressable';
import { PROFILE_MATERIAL, PROFILE_TYPE, useReducedTransparency } from './profileDesign';

// Hex (#RRGGBB) → rgba with alpha; anything else is returned untouched.
function withAlpha(color, alpha) {
  if (typeof color !== 'string' || !/^#([0-9a-f]{6})$/i.test(color)) return color;
  const n = parseInt(color.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${alpha})`;
}

/**
 * Floating, translucent header. Sits absolutely over the scroll view so
 * content scrolls under the blur. `scrollY` (shared value) fades in a
 * hairline once content is under the bar; `onHeight` reports the bar's
 * height so the screen can pad its content.
 */
export default function ProfileHeaderBar({ onOpenSettings, scrollY, onHeight }) {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const topInset = useTopInset();
  const reduceTransparency = useReducedTransparency();
  const dark = colors.mode === 'dark';
  // expo-blur on Android is costly/experimental: use a near-solid fill there.
  const useBlur = Platform.OS === 'ios' && !reduceTransparency;

  const hairlineStyle = useAnimatedStyle(() => ({
    opacity: scrollY
      ? interpolate(
          scrollY.value,
          [0, PROFILE_MATERIAL.headerHairlineFadeDistance],
          [0, 1],
          Extrapolation.CLAMP
        )
      : 0,
  }));

  return (
    <View
      style={[styles.header, { paddingTop: topInset + SPACING.sm }]}
      onLayout={(e) => onHeight?.(e.nativeEvent.layout.height)}
    >
      {useBlur ? (
        <BlurView
          intensity={PROFILE_MATERIAL.headerBlurIntensity}
          tint={dark ? PROFILE_MATERIAL.headerTintDark : PROFILE_MATERIAL.headerTintLight}
          style={StyleSheet.absoluteFill}
        />
      ) : (
        <View
          style={[
            StyleSheet.absoluteFill,
            {
              backgroundColor: reduceTransparency
                ? colors.background
                : withAlpha(colors.background, PROFILE_MATERIAL.headerSolidAlpha),
            },
          ]}
        />
      )}
      <Animated.View style={[styles.hairline, hairlineStyle]} />

      <Text style={styles.headerTitle} accessibilityRole="header">
        Profile
      </Text>
      {/* No gear for guests: Settings is only for signed-in accounts. */}
      {onOpenSettings ? (
        <ProfilePressable
          style={styles.gearBtn}
          scale={0.9}
          onPress={onOpenSettings}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Settings"
        >
          <Settings size={22} color={colors.ink} strokeWidth={1.8} />
        </ProfilePressable>
      ) : null}
    </View>
  );
}

function getStyles(colors) {
  return StyleSheet.create({
    header: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      zIndex: 10,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: SPACING.lg,
      paddingBottom: SPACING.sm,
      overflow: 'hidden',
    },
    hairline: {
      position: 'absolute',
      left: 0,
      right: 0,
      bottom: 0,
      height: StyleSheet.hairlineWidth,
      backgroundColor: colors.divider,
    },
    headerTitle: {
      ...FONTS.display,
      ...PROFILE_TYPE.largeTitle,
      color: colors.ink,
    },
    gearBtn: {
      width: 44,
      height: 44,
      alignItems: 'center',
      justifyContent: 'center',
    },
  });
}
