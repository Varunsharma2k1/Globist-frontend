import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { BadgeCheck } from 'lucide-react-native';
import { useTheme } from '../../../hooks/useTheme';
import { SPACING, RADIUS, FONTS } from '../../../theme';
import { reelReward } from '../../wallet/utils/rewards';

/**
 * Read-only "this tape is for your trip" card, shown only when posting from
 * a booked trip (My Trips / invoice) or a past stay (`stay`, My stays). The
 * agency/host comes from the booking and can't be changed — the tape will
 * appear on their profile (and, for a stay, on the stay's page).
 */
export default function TaggedTripCard({ booking, stay }) {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const agency = stay ? stay.hostName || 'the host' : booking.agency?.name || 'the agency';
  const reward = stay ? Math.max(0, Math.round(stay.reward || 0)) : reelReward(booking);
  const title = stay ? stay.name : booking.trip?.title || 'Your trip';

  return (
    <View style={styles.card}>
      <BadgeCheck size={20} color={colors.success} />
      <View style={{ flex: 1 }}>
        <Text style={styles.title} numberOfLines={1}>
          {title}
        </Text>
        <Text style={styles.sub}>
          Tagged with {agency} · shows on their profile
          {reward ? ` · earns ₹${reward.toLocaleString('en-IN')}` : ''}
        </Text>
      </View>
    </View>
  );
}

function getStyles(colors) {
  return StyleSheet.create({
    card: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: SPACING.sm,
      padding: SPACING.md,
      borderRadius: RADIUS.md,
      backgroundColor: colors.successBg,
      marginBottom: SPACING.md,
    },
    title: { ...FONTS.heading, fontSize: 14, lineHeight: 19, color: colors.ink },
    sub: { ...FONTS.body, fontSize: 12, lineHeight: 16, color: colors.textMuted, marginTop: 2 },
  });
}
