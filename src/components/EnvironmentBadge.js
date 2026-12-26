import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../hooks/useTheme';
import { CONFIG } from '../config';
import { FONTS, FONT_SIZE, RADIUS } from '../theme';

/**
 * A small "TEST" label at the top of every screen in the TripTape Test app
 * (the staging copy), so nobody mistakes it for the real app. Shows nothing
 * in the real app. Taps go straight through it to the screen below.
 */
export default function EnvironmentBadge() {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  if (CONFIG.APP_ENV !== 'staging') return null;

  return (
    <View pointerEvents="none" style={[styles.wrap, { top: insets.top + 2 }]}>
      <View style={[styles.pill, { borderColor: colors.text, backgroundColor: colors.background }]}>
        <Text style={[styles.label, { color: colors.text }]}>TEST</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 999, // above screens and sheets, below the upload banner (1000)
    elevation: 999, // Android needs elevation too
  },
  pill: {
    borderWidth: 1,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 8,
    paddingVertical: 1,
  },
  label: {
    fontFamily: FONTS.heading,
    fontSize: FONT_SIZE.caption,
    letterSpacing: 1,
  },
});
