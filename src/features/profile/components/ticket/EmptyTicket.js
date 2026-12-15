import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ticket } from 'lucide-react-native';
import Button from '../../../../components/Button';
import { useTheme } from '../../../../hooks/useTheme';
import { SPACING } from '../../../../theme';
import { T, S, TITLE_SCALE } from './styles';

/** Dashed ticket outline: no bookings yet. */
export default function EmptyTicket({ onExplore }) {
  const { colors, typography } = useTheme();
  return (
    <View style={[S.card, styles.card, { borderColor: colors.divider }]}>
      <Ticket size={32} color={colors.textMuted} strokeWidth={1.5} />
      <Text style={[T.title, { color: colors.text }]} maxFontSizeMultiplier={TITLE_SCALE}>
        No trips yet
      </Text>
      <Text style={[typography.body, styles.sub, { color: colors.textMuted }]}>
        Book a trip from any tape or Explore. Its pass shows up here.
      </Text>
      <Button title="Explore trips" onPress={onExplore} style={styles.btn} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    alignItems: 'center',
    gap: SPACING.sm,
    paddingVertical: SPACING.xl,
    paddingHorizontal: SPACING.lg,
    borderStyle: 'dashed',
    borderWidth: 1.5,
  },
  sub: { textAlign: 'center' },
  btn: { marginTop: SPACING.sm, paddingHorizontal: SPACING.xl },
});
