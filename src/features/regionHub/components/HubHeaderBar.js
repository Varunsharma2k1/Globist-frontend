import React from 'react';
import { View, Pressable, StyleSheet, Platform } from 'react-native';
import { BlurView } from 'expo-blur';
import Animated, {
  interpolate,
  useAnimatedStyle,
  useDerivedValue,
  Extrapolation,
} from 'react-native-reanimated';
import { ChevronLeft } from 'lucide-react-native';
import { useTheme } from '../../../hooks/useTheme';
import { FONTS, SPACING } from '../../../theme';
import { MATERIAL } from '../../../theme/apple';

const BAR = 48;

/**
 * A round button that reads on a photo (white on frosted dark) and on the
 * solid bar (ink, no fill). The two looks cross-fade with `solid` (0..1).
 */
function RoundButton({ icon: Icon, onPress, label, solid, colors }) {
  const onPhoto = useAnimatedStyle(() => ({ opacity: 1 - solid.value }));
  const onBar = useAnimatedStyle(() => ({ opacity: solid.value }));
  const icon = (color) => <Icon size={20} color={color} strokeWidth={2.2} />;
  return (
    <Pressable
      onPress={onPress}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.round, pressed && { opacity: 0.6 }]}
    >
      <Animated.View style={[StyleSheet.absoluteFill, styles.glass, onPhoto]}>
        {icon(colors.white)}
      </Animated.View>
      <Animated.View style={[StyleSheet.absoluteFill, styles.center, onBar]}>
        {icon(colors.ink)}
      </Animated.View>
    </Pressable>
  );
}

/**
 * Floating controls over the hero that turn into a frosted bar with the
 * region name once the hero scrolls away (iOS large-title behaviour).
 */
export default function HubHeaderBar({ title, scrollY, fadeStart, topInset, onBack }) {
  const { colors } = useTheme();
  const solid = useDerivedValue(() =>
    interpolate(scrollY.value, [fadeStart - 60, fadeStart], [0, 1], Extrapolation.CLAMP)
  );
  const barStyle = useAnimatedStyle(() => ({ opacity: solid.value }));

  return (
    <View
      style={[styles.wrap, { paddingTop: topInset, height: topInset + BAR }]}
      pointerEvents="box-none"
    >
      <Animated.View style={[StyleSheet.absoluteFill, barStyle]} pointerEvents="none">
        {Platform.OS === 'ios' ? (
          <BlurView
            intensity={MATERIAL.chromeBlurIntensity}
            tint={colors.mode === 'dark' ? MATERIAL.chromeTintDark : MATERIAL.chromeTintLight}
            style={StyleSheet.absoluteFill}
          />
        ) : (
          <View
            style={[
              StyleSheet.absoluteFill,
              { backgroundColor: colors.background, opacity: MATERIAL.chromeSolidAlpha },
            ]}
          />
        )}
        <View style={[styles.hairline, { backgroundColor: colors.divider }]} />
      </Animated.View>
      <RoundButton icon={ChevronLeft} onPress={onBack} label="Back" solid={solid} colors={colors} />
      <Animated.Text
        style={[styles.title, { color: colors.heading }, barStyle]}
        numberOfLines={1}
        accessibilityElementsHidden
      >
        {title}
      </Animated.Text>
      {/* Balances the back button so the title stays centred. */}
      <View style={styles.round} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.sm + 4,
    zIndex: 10,
  },
  hairline: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: StyleSheet.hairlineWidth,
  },
  round: { width: 36, height: 36, borderRadius: 18, overflow: 'hidden' },
  glass: {
    backgroundColor: 'rgba(0,0,0,0.28)',
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: { alignItems: 'center', justifyContent: 'center' },
  title: {
    flex: 1,
    textAlign: 'center',
    ...FONTS.semibold,
    fontSize: 17,
    marginHorizontal: SPACING.sm,
  },
});
