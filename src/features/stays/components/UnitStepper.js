import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { Minus, Plus } from 'lucide-react-native';
import { useTheme } from '../../../hooks/useTheme';
import { SPACING, FONTS } from '../../../theme';

/** Small − n + control (how many beds / rooms). */
export default function UnitStepper({ value, min, max, onChange, label }) {
  const { colors } = useTheme();
  const btn = (delta, Icon, off) => (
    <Pressable
      onPress={() => onChange(value + delta)}
      disabled={off}
      hitSlop={6}
      style={[styles.btn, { borderColor: colors.divider }]}
      accessibilityRole="button"
      accessibilityLabel={`${delta > 0 ? 'More' : 'Fewer'} ${label}`}
    >
      <Icon size={16} color={off ? colors.textMuted : colors.ink} />
    </Pressable>
  );
  return (
    <View style={styles.stepper} accessible accessibilityLabel={`${value} ${label}`}>
      {btn(-1, Minus, value <= min)}
      <Text style={[styles.value, { color: colors.text }]}>{value}</Text>
      {btn(1, Plus, value >= max)}
    </View>
  );
}

const styles = StyleSheet.create({
  stepper: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
  btn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  value: { ...FONTS.semibold, fontSize: 16, minWidth: 22, textAlign: 'center' },
});
