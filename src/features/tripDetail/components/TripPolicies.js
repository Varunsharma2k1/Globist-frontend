import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Info, ShieldCheck } from 'lucide-react-native';
import { useTheme } from '../../../hooks/useTheme';
import SoonCard from '../../regionHub/components/SoonCard';
import { SPACING, RADIUS, FONTS } from '../../../theme';

/** The agency's important notes and cancellation policy; "coming soon" if not written yet. */
export default function TripPolicies({ notes, cancellationPolicy }) {
  const { colors, typography } = useTheme();
  const styles = getStyles(colors);
  const blocks = [
    { title: 'Important notes', icon: Info, text: notes },
    { title: 'Cancellation policy', icon: ShieldCheck, text: cancellationPolicy },
  ];

  return blocks.map(({ title, icon: Icon, text }) => (
    <View key={title} style={styles.block}>
      <Text style={typography.h3}>{title}</Text>
      {text?.trim() ? (
        <View style={styles.card}>
          <Icon size={16} strokeWidth={1.75} color={colors.textMuted} style={styles.icon} />
          <Text style={styles.text}>{text.trim()}</Text>
        </View>
      ) : (
        <View style={styles.soon}>
          <SoonCard icon={Icon} text={`The ${title.toLowerCase()} will be live here soon.`} />
        </View>
      )}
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
    soon: { marginTop: SPACING.sm },
    text: { flex: 1, ...FONTS.body, fontSize: 14, lineHeight: 21, color: colors.text },
  });
}
