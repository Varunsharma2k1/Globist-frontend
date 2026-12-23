import React, { useEffect, useState } from 'react';
import { View, Text, Pressable, Alert, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { X } from 'lucide-react-native';
import Button from '../../../components/Button';
import Skeleton from '../../../components/Skeleton';
import BottomSheet, { SHEET_CLOSE_MS } from '../../../components/BottomSheet';
import ChipRow from '../../agency/components/ChipRow';
import { useTheme } from '../../../hooks/useTheme';
import { getStayCancelQuote, cancelMyStay, prettyDay } from '../../../api/stays';
import { apiMessage } from '../../../api/agencyPortal';
import { SPACING, RADIUS, FONTS } from '../../../theme';
import { inr } from '../utils/stayForm';

/**
 * "Cancel this stay?" from the booking screen. Shows exactly what comes back
 * (worked out by the server from the stay's policy and today's date) before
 * anything happens, asks why (optional), then cancels. The amount seen is
 * sent along, so if it changed meanwhile (sheet left open past midnight) the
 * server refuses and the new amount is shown instead.
 */
export default function CancelStaySheet({ visible, booking, onClose, onCancelled }) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [quote, setQuote] = useState(null);
  const [error, setError] = useState(null);
  const [reason, setReason] = useState(null);
  const [busy, setBusy] = useState(false);
  const id = booking?._id;

  const load = () => {
    setQuote(null);
    setError(null);
    getStayCancelQuote(id).then(setQuote, (e) => setError(apiMessage(e)));
  };
  useEffect(() => {
    if (visible && id) {
      setReason(null);
      load();
    }
  }, [visible, id]); // eslint-disable-line react-hooks/exhaustive-deps

  const confirm = async () => {
    setBusy(true);
    try {
      await cancelMyStay(id, { reason: reason || undefined, expectRefund: quote.amount });
      onClose();
      setTimeout(onCancelled, SHEET_CLOSE_MS); // after the sheet has slid away
    } catch (e) {
      if (e?.response?.data?.code === 'REFUND_CHANGED') {
        Alert.alert('Refund updated', 'The refund for this stay changed. Check the new amount.');
        load();
      } else {
        Alert.alert('Could not cancel', apiMessage(e));
      }
    } finally {
      setBusy(false);
    }
  };

  const muted = { color: colors.textMuted };
  const ink = { color: colors.heading };
  const stay = booking?.stay || {};

  return (
    <BottomSheet visible={visible} onClose={onClose} dragBody>
      <View style={[styles.body, { paddingBottom: insets.bottom + SPACING.md }]}>
        <View style={styles.header}>
          <Text style={[styles.heading, ink]}>Cancel this stay?</Text>
          <Pressable onPress={onClose} hitSlop={12} accessibilityLabel="Close">
            <X size={20} color={colors.text} />
          </Pressable>
        </View>
        {booking ? (
          <Text style={[styles.small, muted]} numberOfLines={1}>
            {`${stay.name || 'Your stay'} · ${prettyDay(booking.checkIn)} → ${prettyDay(booking.checkOut)}`}
          </Text>
        ) : null}

        {error ? (
          <Text style={[styles.note, { color: colors.error }]}>{error}</Text>
        ) : !quote ? (
          <>
            <Skeleton width="100%" height={120} style={styles.gap} />
            <Skeleton width="100%" height={40} style={styles.gap} />
          </>
        ) : (
          <>
            <View style={[styles.card, { backgroundColor: colors.surfaceMuted }]}>
              <Row label="You paid" value={inr(quote.total)} colors={colors} />
              <Row
                label={`Refund (${quote.percent}%)`}
                value={inr(quote.amount)}
                colors={colors}
                strong
                tone={quote.amount ? colors.success : colors.error}
              />
              {quote.kept ? (
                <Row label="Not refunded" value={inr(quote.kept)} colors={colors} />
              ) : null}
              <Text style={[styles.small, styles.policy, muted]}>
                {`${quote.policy.label} policy: ${quote.policy.summary}`}
              </Text>
            </View>

            <Text style={[styles.note, { color: quote.amount ? colors.text : colors.error }]}>
              {quote.amount
                ? `${inr(quote.amount)} goes back to your original payment method, usually within ${quote.refundDays}. You can follow it on this booking.`
                : 'Under this stay’s policy, cancelling now gets nothing back. Your beds still go back on sale for others.'}
            </Text>

            <Text style={[styles.label, ink]}>Why are you cancelling? (optional)</Text>
            <ChipRow options={quote.reasons} value={reason} onChange={setReason} />

            <Button
              title={
                quote.amount ? `Cancel & refund ${inr(quote.amount)}` : 'Cancel without refund'
              }
              loading={busy}
              onPress={confirm}
              style={[styles.cta, { backgroundColor: colors.error }]}
            />
          </>
        )}
        <Button
          title="Keep my stay"
          variant="outline"
          onPress={onClose}
          style={{ marginTop: SPACING.sm }}
        />
      </View>
    </BottomSheet>
  );
}

function Row({ label, value, colors, strong, tone }) {
  const font = strong ? FONTS.heading : FONTS.body;
  return (
    <View style={styles.row}>
      <Text style={[font, styles.rowText, { color: colors.text }]}>{label}</Text>
      <Text style={[font, styles.rowText, { color: tone || colors.text }]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  body: { paddingHorizontal: SPACING.lg, paddingTop: SPACING.xs },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  heading: { ...FONTS.heading, fontSize: 20, lineHeight: 26 },
  small: { ...FONTS.body, fontSize: 13, lineHeight: 18 },
  gap: { marginTop: SPACING.md },
  card: { borderRadius: RADIUS.md, padding: SPACING.md, marginTop: SPACING.md },
  row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4 },
  rowText: { fontSize: 15, lineHeight: 21 },
  policy: { marginTop: SPACING.sm },
  note: { ...FONTS.body, fontSize: 13, lineHeight: 19, marginTop: SPACING.md },
  label: { ...FONTS.semibold, fontSize: 14, marginTop: SPACING.md, marginBottom: SPACING.sm },
  cta: { marginTop: SPACING.lg },
});
