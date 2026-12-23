import React from 'react';
import { View, StyleSheet } from 'react-native';
import { useTheme } from '../../../../hooks/useTheme';
import { SPACING, RADIUS } from '../../../../theme';

/** Loading shape of the partner profile: pass card, setup card, numbers. */
export default function PartnerSkeleton() {
  const { colors } = useTheme();
  const fill = { backgroundColor: colors.surfaceMuted };
  return (
    <View accessibilityLabel="Loading your business" accessible>
      <View style={[styles.card, fill]} />
      <View style={[styles.setup, fill]} />
      <View style={[styles.title, fill]} />
      <View style={[styles.ledger, fill]} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: { height: 168, borderRadius: RADIUS.lg },
  setup: { height: 150, borderRadius: RADIUS.lg, marginTop: SPACING.md },
  title: {
    width: 96,
    height: 16,
    borderRadius: 8,
    marginTop: SPACING.lg,
    marginBottom: SPACING.sm + 4,
  },
  ledger: { height: 208, borderRadius: RADIUS.lg },
});
