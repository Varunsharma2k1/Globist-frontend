import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '../../../hooks/useTheme';
import { SPACING, FONTS, RADIUS } from '../../../theme';

/** The three steps of a WhatsApp booking, numbered. */
export default function RequestSteps({ agencyName }) {
  const { colors } = useTheme();
  const steps = [
    'Say hi on WhatsApp (the message is ready, with your code).',
    `Pay ${agencyName} the way they ask: UPI, bank or cash.`,
    'Come back and tap “I’ve paid”.',
  ];
  return (
    <View style={styles.steps}>
      {steps.map((s, i) => (
        <View key={s} style={styles.step}>
          <Text style={[styles.no, { backgroundColor: colors.surfaceMuted, color: colors.ink }]}>
            {i + 1}
          </Text>
          <Text style={[styles.text, { color: colors.text }]}>{s}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  steps: { width: '100%', gap: SPACING.sm, marginVertical: SPACING.md },
  step: { flexDirection: 'row', gap: SPACING.sm, alignItems: 'flex-start' },
  no: {
    ...FONTS.bold,
    fontSize: 12,
    width: 22,
    height: 22,
    lineHeight: 22,
    textAlign: 'center',
    borderRadius: RADIUS.pill,
    overflow: 'hidden',
  },
  text: { flex: 1, ...FONTS.body, fontSize: 14, lineHeight: 20 },
});
