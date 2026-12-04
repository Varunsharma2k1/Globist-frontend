import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Info, ShieldCheck } from 'lucide-react-native';
import { useTheme } from '../../../hooks/useTheme';
import { SPACING, RADIUS, FONTS } from '../../../theme';

/** The agency's important notes and cancellation policy (each only if written). */
export default function TripPolicies({ notes, cancellationPolicy }) {
  const { colors, typography } = useTheme();
  const styles = getStyles(colors);
  const blocks = [
    { title: 'Important notes', icon: Info, text: notes },
    { title: 'Cancellation policy', icon: ShieldCheck, text: cancellationPolicy },
  ].filter((b) => b.text?.trim());
  if (!blocks.length) return null;

  return blocks.map(({ title, icon: Icon, text }) => (
    <View key={title} style={styles.block}>
      <Text style={typography.h3}>{title}</Text>
      <View style={styles.card}>
        <Icon size={16} strokeWidth={1.75} color={colors.textMuted} style={styles.icon} />
        <Text style={styles.text}>{text.trim()}</Text>
      </View>
    </View>
  ));
}

function getStyles(colors) {
  return StyleSheet.create({
    block: { marginBottom: SPACING.lg },
    card: {
      flexDirection: 'row',
      gap: SPACING.sm,
      marginTop: SPACING.sm,
      padding: SPACING.md,
      borderRadius: RADIUS.md,
      backgroundColor: colors.surfaceMuted,
    },
    icon: { marginTop: 2 },
    text: { flex: 1, ...FONTS.body, fontSize: 14, lineHeight: 21, color: colors.text },
  });
}
