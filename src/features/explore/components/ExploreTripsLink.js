import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ticket, ChevronRight } from 'lucide-react-native';
import PressableScale from '../../../components/PressableScale';
import { useTheme } from '../../../hooks/useTheme';
import { FONTS, SPACING, RADIUS } from '../../../theme';

/**
 * Explore's search finds states; this row catches a place instead
 * ("Manali", "Spiti") and goes straight to its trips, so typing a place is
 * never a dead end. Hidden when no trip matches.
 */
export default function ExploreTripsLink({ query, count, onPress }) {
  const { colors } = useTheme();
  if (!count) return null;
  const noun = count === 1 ? 'trip' : 'trips';
  return (
    <PressableScale
      onPress={onPress}
      scaleTo={0.98}
      style={[styles.row, { backgroundColor: colors.surfaceMuted }]}
      accessibilityRole="button"
      accessibilityLabel={`See ${count} ${noun} for ${query}`}
    >
      <Ticket size={20} color={colors.ink} strokeWidth={2} />
      <View style={styles.copy}>
        <Text style={[styles.title, { color: colors.ink }]} numberOfLines={1}>
          {count} {noun} for “{query}”
        </Text>
        <Text style={[styles.sub, { color: colors.textMuted }]}>See dates and prices</Text>
      </View>
      <ChevronRight size={18} color={colors.textMuted} />
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md - 4,
    padding: SPACING.md,
    borderRadius: RADIUS.md,
    marginTop: SPACING.md,
    marginBottom: SPACING.sm + 2,
  },
  copy: { flex: 1 },
  title: { ...FONTS.semibold, fontSize: 15, lineHeight: 20 },
  sub: { ...FONTS.body, fontSize: 12.5, lineHeight: 17, marginTop: 1 },
});
