import React, { useState } from 'react';
import { View, Text, Alert, StyleSheet } from 'react-native';
import { CreditCard } from 'lucide-react-native';
import Button from '../../../components/Button';
import { useTheme } from '../../../hooks/useTheme';
import { resumeStayCheckout, cancelMyStay } from '../../../api/stays';
import { apiMessage } from '../../../api/agencyPortal';
import { runCheckout } from '../../payments/checkout';
import { SPACING, RADIUS, FONTS } from '../../../theme';
import { inr } from '../utils/stayForm';

const time = (iso) =>
  iso ? new Date(iso).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) : '';

/**
 * A booking awaiting payment (online payment on): the beds are held until
 * `holdExpiresAt`. "Pay now" reopens the same gateway order; "Cancel" frees
 * the beds at once (nothing was paid, so nothing to refund). `onChange`
 * reloads the booking after either.
 */
export default function StayPaymentCard({ b, onChange }) {
  const { colors } = useTheme();
  const [busy, setBusy] = useState(null); // 'pay' | 'cancel'
  if (b.status !== 'pending') return null;
  // A deposit stay pays only part online now; full-online stays pay it all.
  const dueNow = b.paymentPlan?.dueNowPaise ? b.paymentPlan.dueNowPaise / 100 : b.totalAmount;

  const pay = async () => {
    setBusy('pay');
    try {
      const fresh = await resumeStayCheckout(b._id);
      const out = await runCheckout(fresh.checkout, { bookingId: b._id, kind: 'stay' });
      if (!out.paid && out.reason !== 'cancelled') {
        Alert.alert('Payment didn’t go through', out.message || 'Try again.');
      }
    } catch (e) {
      Alert.alert('Can’t pay for this booking', apiMessage(e));
    } finally {
      setBusy(null);
      onChange();
    }
  };

  const cancel = () =>
    Alert.alert(
      'Cancel this booking?',
      'Nothing was paid, so the held beds just go back on sale.',
      [
        { text: 'Keep it', style: 'cancel' },
        {
          text: 'Cancel booking',
          style: 'destructive',
          onPress: async () => {
            setBusy('cancel');
            try {
              await cancelMyStay(b._id);
            } catch (e) {
              Alert.alert('Could not cancel', apiMessage(e));
            } finally {
              setBusy(null);
              onChange();
            }
          },
        },
      ]
    );

  return (
    <View style={[styles.card, { backgroundColor: colors.surfaceMuted }]}>
      <View style={styles.row}>
        <CreditCard size={20} color={colors.ink} />
        <View style={styles.copy}>
          <Text style={[styles.title, { color: colors.ink }]}>
            {`Pay ${inr(dueNow)} to confirm`}
          </Text>
          <Text style={[styles.sub, { color: colors.textMuted }]}>
            {b.holdExpiresAt
              ? `Your booking is held until ${time(b.holdExpiresAt)}. After that it’s released.`
              : 'Your booking is held for a few minutes.'}
          </Text>
        </View>
      </View>
      <Button
        title={`Pay ${inr(dueNow)}`}
        onPress={pay}
        loading={busy === 'pay'}
        style={{ marginTop: SPACING.sm + 2 }}
      />
      <Button
        title="Cancel booking"
        variant="outline"
        onPress={cancel}
        loading={busy === 'cancel'}
        style={{ marginTop: SPACING.sm }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  card: { padding: SPACING.md, borderRadius: RADIUS.md, marginTop: SPACING.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
  copy: { flex: 1 },
  title: { ...FONTS.heading, fontSize: 15, lineHeight: 20 },
  sub: { ...FONTS.body, fontSize: 12, lineHeight: 17, marginTop: 2 },
});
