import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { BadgeCheck, Clock, Landmark } from 'lucide-react-native';
import { useTheme } from '../../../hooks/useTheme';
import { SPACING, RADIUS, FONTS } from '../../../theme';

/** The saved payout account, masked, with its check status. */
export default function PayoutSummary({ payout }) {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const verified = payout.status === 'verified';
  const StatusIcon = verified ? BadgeCheck : Clock;

  return (
    <View style={styles.card}>
      <View style={styles.row}>
        <Landmark size={20} color={colors.ink} />
        <Text style={styles.bank} numberOfLines={1}>
          {payout.bankName || 'Bank account'} ••{payout.accountLast4}
        </Text>
      </View>
      <View style={[styles.status, verified ? styles.ok : styles.wait]}>
        <StatusIcon size={14} color={verified ? colors.success : colors.accent} />
        <Text style={styles.statusText}>
          {verified ? 'Verified with your PAN and bank' : 'Under review by our team'}
        </Text>
      </View>
      <Line styles={styles} k="Name at bank" v={payout.nameAtBank} />
      <Line styles={styles} k="IFSC" v={payout.ifsc} />
      <Line styles={styles} k="PAN" v={`${payout.panMasked} · ${payout.panType}`} />
      <Line styles={styles} k="Name on PAN" v={payout.panName} />
    </View>
  );
}

const Line = ({ styles, k, v }) =>
  v ? (
    <View style={styles.line}>
      <Text style={styles.key}>{k}</Text>
      <Text style={styles.value} numberOfLines={1}>
        {v}
      </Text>
    </View>
  ) : null;

function getStyles(colors) {
  return StyleSheet.create({
    card: {
      backgroundColor: colors.surfaceMuted,
      borderRadius: RADIUS.lg,
      padding: SPACING.lg,
      marginBottom: SPACING.lg,
    },
    row: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
    bank: { ...FONTS.heading, fontSize: 17, color: colors.text, flexShrink: 1 },
    status: {
      flexDirection: 'row',
      alignItems: 'center',
      alignSelf: 'flex-start',
      gap: SPACING.xs,
      borderRadius: RADIUS.md,
      paddingVertical: SPACING.xs,
      paddingHorizontal: SPACING.sm,
      marginTop: SPACING.sm,
      marginBottom: SPACING.sm,
    },
    ok: { backgroundColor: colors.background },
    wait: { backgroundColor: colors.accentSoft },
    statusText: { ...FONTS.semibold, fontSize: 12, color: colors.text },
    line: { flexDirection: 'row', justifyContent: 'space-between', marginTop: SPACING.xs },
    key: { ...FONTS.body, fontSize: 13, color: colors.textMuted },
    value: {
      ...FONTS.semibold,
      fontSize: 13,
      color: colors.text,
      flexShrink: 1,
      marginLeft: SPACING.md,
    },
  });
}
