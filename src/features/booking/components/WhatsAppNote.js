import React from 'react';
import { Text, StyleSheet } from 'react-native';
import { useTheme } from '../../../hooks/useTheme';
import { SPACING, FONTS } from '../../../theme';

/** WhatsApp booking: the money goes to the agency directly, never through the app. */
export default function WhatsAppNote({ agencyName }) {
  const { colors } = useTheme();
  return (
    <Text style={[styles.note, { color: colors.textMuted, backgroundColor: colors.surfaceMuted }]}>
      You pay {agencyName || 'the agency'} directly. Tap below to hold your seats and chat with them
      on WhatsApp.
    </Text>
  );
}

const styles = StyleSheet.create({
  note: {
    ...FONTS.body,
    fontSize: 14,
    lineHeight: 20,
    borderRadius: 12,
    padding: SPACING.md,
    marginVertical: SPACING.md,
  },
});
