import React from 'react';
import { View, StyleSheet } from 'react-native';
import Skeleton from '../../../../components/Skeleton';
import { useTheme } from '../../../../hooks/useTheme';
import { SPACING, RADIUS } from '../../../../theme';
import { PHOTO, S } from './styles';

/** Ticket-shaped placeholder while My Trips loads. */
export default function TicketSkeleton() {
  const { colors } = useTheme();
  return (
    <View
      style={[
        S.card,
        styles.card,
        { backgroundColor: colors.surface, borderColor: colors.divider },
      ]}
      accessibilityLabel="Loading your trips"
    >
      <View style={styles.top}>
        <Skeleton width={PHOTO} height={PHOTO} radius={RADIUS.md} />
        <View style={styles.lines}>
          <Skeleton width="45%" height={SPACING.sm + 2} radius={RADIUS.sm} />
          <Skeleton width="85%" height={SPACING.md} radius={RADIUS.sm} />
          <Skeleton width="35%" height={SPACING.md + 2} radius={RADIUS.sm} />
        </View>
      </View>
      <Skeleton width="100%" height={SPACING.xl} radius={RADIUS.sm} />
      <Skeleton width="60%" height={SPACING.lg} radius={RADIUS.sm} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: { padding: SPACING.md - 2, gap: SPACING.md },
  top: { flexDirection: 'row', gap: SPACING.sm + SPACING.xs },
  lines: { flex: 1, gap: SPACING.sm, justifyContent: 'center' },
});
