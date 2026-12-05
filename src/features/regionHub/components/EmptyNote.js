import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Compass } from 'lucide-react-native';
import { useTheme } from '../../../hooks/useTheme';
import { FONTS, SPACING } from '../../../theme';

/** Quiet empty state for lists (icon + one line, optional action below). */
export default function EmptyNote({ text, children }) {
  const { colors } = useTheme();
  return (
    <View style={styles.wrap}>
      <Compass size={28} color={colors.textMuted} strokeWidth={1.8} />
      <Text style={[styles.text, { color: colors.textMuted }]}>{text}</Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', paddingVertical: SPACING.xxl, paddingHorizontal: SPACING.lg },
  text: { ...FONTS.body, fontSize: 14, marginTop: SPACING.sm + 2, textAlign: 'center' },
});
