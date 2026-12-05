import React from 'react';
import { View, Text, Pressable, ScrollView, StyleSheet } from 'react-native';
import { Minus, Plus } from 'lucide-react-native';
import { useTheme } from '../../../hooks/useTheme';
import { FONTS, SPACING, RADIUS } from '../../../theme';

/** A selectable capsule (instant state; no animation needed for a tap). */
export function Choice({ label, selected, onPress }) {
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      style={({ pressed }) => [
        styles.choice,
        selected
          ? { backgroundColor: colors.ink, borderColor: colors.ink }
          : { backgroundColor: 'transparent', borderColor: colors.divider },
        pressed && { opacity: 0.75 },
      ]}
    >
      <Text style={[styles.choiceText, { color: selected ? colors.inkContrast : colors.text }]}>
        {label}
      </Text>
    </Pressable>
  );
}

/** A horizontal row of choices that scrolls when it doesn't fit. */
export function ChoiceRow({ children }) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.row}
      keyboardShouldPersistTaps="handled"
    >
      {children}
    </ScrollView>
  );
}

/** Wrapping choices (vibes). */
export function ChoiceWrap({ children }) {
  return <View style={styles.wrap}>{children}</View>;
}

/** "Who's going" stepper, 1–12 (the group-plan member cap). */
export function Stepper({ value, onChange, min = 1, max = 12 }) {
  const { colors } = useTheme();
  const btn = (Icon, next, disabled, label) => (
    <Pressable
      onPress={() => onChange(next)}
      disabled={disabled}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [
        styles.stepBtn,
        { borderColor: colors.divider, opacity: disabled ? 0.35 : pressed ? 0.6 : 1 },
      ]}
    >
      <Icon size={18} color={colors.ink} strokeWidth={2.4} />
    </Pressable>
  );
  return (
    <View style={styles.stepper}>
      <View>
        <Text style={[styles.stepValue, { color: colors.ink }]}>
          {value} {value === 1 ? 'person' : 'people'}
        </Text>
        <Text style={[styles.stepHint, { color: colors.textMuted }]}>
          {value === 1 ? 'Solo trip' : value <= 4 ? 'Friends or family' : 'Group trip'}
        </Text>
      </View>
      <View style={styles.stepBtns}>
        {btn(Minus, value - 1, value <= min, 'One fewer')}
        {btn(Plus, value + 1, value >= max, 'One more')}
      </View>
    </View>
  );
}

/** Small uppercase label above each control. */
export function FieldLabel({ children }) {
  const { colors } = useTheme();
  return <Text style={[styles.label, { color: colors.textMuted }]}>{children}</Text>;
}

const styles = StyleSheet.create({
  choice: {
    paddingHorizontal: 14,
    height: 36,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    justifyContent: 'center',
  },
  choiceText: { ...FONTS.semibold, fontSize: 14 },
  row: { gap: 8, paddingRight: SPACING.lg },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  stepper: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  stepValue: { ...FONTS.heading, fontSize: 20 },
  stepHint: { ...FONTS.body, fontSize: 13, marginTop: 2 },
  stepBtns: { flexDirection: 'row', gap: 10 },
  stepBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    ...FONTS.semibold,
    fontSize: 12,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
    marginTop: SPACING.lg,
    marginBottom: SPACING.sm + 2,
  },
});
