import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Card from '../../../components/Card';
import { useTheme } from '../../../hooks/useTheme';
import { SPACING, FONTS } from '../../../theme';

export default function PriceBreakdownCard({
  travelers,
  pricePerPerson,
  occupancyLabel,
  subtotal,
  serviceFee,
  feePercent = 0,
  gst = 0,
  gstPercent = 0,
  totalPrice,
  walletUsed = 0,
  amountToPay = totalPrice,
}) {
  const { colors } = useTheme();
  const styles = getStyles(colors);

  return (
    <Card style={styles.breakdownCard}>
      <Text style={styles.breakdownTitle}>Price Summary</Text>
      <View style={styles.breakdownRow}>
        <Text style={styles.breakdownLabel}>
          {travelers} traveller{travelers > 1 ? 's' : ''} × ₹{pricePerPerson.toLocaleString()}
          {occupancyLabel ? ` (${occupancyLabel.toLowerCase()})` : ''}
        </Text>
        <Text style={styles.breakdownVal}>₹{subtotal.toLocaleString()}</Text>
      </View>
      {gst > 0 ? (
        <View style={styles.breakdownRow}>
          <Text style={styles.breakdownLabel}>GST ({gstPercent}%)</Text>
          <Text style={styles.breakdownVal}>₹{gst.toLocaleString()}</Text>
        </View>
      ) : null}
      <View style={styles.breakdownRow}>
        <Text style={styles.breakdownLabel}>TripTape fee ({feePercent}%)</Text>
        <Text style={styles.breakdownVal}>₹{serviceFee.toLocaleString()}</Text>
      </View>
      {walletUsed > 0 ? (
        <>
          <View style={[styles.breakdownRow, styles.totalRow]}>
            <Text style={styles.breakdownLabel}>Total</Text>
            <Text style={styles.breakdownVal}>₹{totalPrice.toLocaleString()}</Text>
          </View>
          <View style={styles.breakdownRow}>
            <Text style={[styles.breakdownLabel, { color: colors.success }]}>
              Wallet ({walletUsed.toLocaleString()} points)
            </Text>
            <Text style={[styles.breakdownVal, { color: colors.success }]}>
              −₹{walletUsed.toLocaleString()}
            </Text>
          </View>
        </>
      ) : null}
      <View style={[styles.breakdownRow, styles.totalRow]}>
        <Text style={styles.totalLabel}>{walletUsed > 0 ? 'To pay' : 'Total'}</Text>
        <Text style={styles.totalVal}>₹{amountToPay.toLocaleString()}</Text>
      </View>
    </Card>
  );
}

function getStyles(colors) {
  return StyleSheet.create({
    breakdownCard: {
      marginTop: SPACING.sm,
    },
    breakdownTitle: {
      ...FONTS.heading,
      fontSize: 14,
      lineHeight: 19,
      color: colors.ink,
      marginBottom: SPACING.md,
    },
    breakdownRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginBottom: SPACING.xs,
    },
    breakdownLabel: {
      ...FONTS.body,
      fontSize: 14,
      lineHeight: 19,
      color: colors.textMuted,
    },
    breakdownVal: {
      ...FONTS.semibold,
      fontSize: 14,
      lineHeight: 19,
      color: colors.text,
    },
    totalRow: {
      borderTopWidth: 1,
      borderTopColor: colors.divider,
      paddingTop: SPACING.sm,
      marginTop: SPACING.sm,
    },
    totalLabel: {
      ...FONTS.heading,
      fontSize: 18,
      lineHeight: 23,
      color: colors.ink,
    },
    totalVal: {
      ...FONTS.heading,
      fontSize: 18,
      lineHeight: 23,
      color: colors.ink,
    },
  });
}
