import React, { useState } from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import BottomSheet from '../../../components/BottomSheet';
import Button from '../../../components/Button';
import { useTheme } from '../../../hooks/useTheme';
import { disputeAgencyBooking, apiMessage } from '../../../api/agencyPortal';
import { SPACING, FONTS, RADIUS } from '../../../theme';

const REASONS = [
  { key: 'not_my_customer', label: 'Not my customer', hint: 'I never heard from this person.' },
  { key: 'not_paid', label: 'They haven’t paid', hint: 'They said they paid, but I got nothing.' },
  { key: 'cancelled', label: 'Booking was cancelled', hint: 'We agreed to cancel it.' },
];

/**
 * The agency objects to a WhatsApp booking. Before the trip, "cancelled"
 * simply cancels it (seats back). Anything else goes to TripTape to review,
 * and no points move until it's decided.
 *
 * @param {object|null} booking  null = closed
 * @param {Function} [send]      (id, reason) => Promise; stays pass their own
 */
export default function DisputeSheet({
  booking,
  onClose,
  onDone,
  send: sendFn = disputeAgencyBooking,
}) {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const [reason, setReason] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const close = () => {
    if (busy) return;
    setReason(null);
    setError(null);
    onClose();
  };

  const send = async () => {
    if (!reason || !booking) return;
    setBusy(true);
    setError(null);
    try {
      const out = await sendFn(booking._id, reason);
      setReason(null);
      onDone?.(out);
      onClose();
    } catch (e) {
      setError(apiMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <BottomSheet visible={Boolean(booking)} onClose={close} dragBody>
      <View style={styles.body}>
        <Text style={styles.title}>Report a problem</Text>
        <Text style={styles.sub}>
          {booking?.user?.name || 'Traveller'}
          {booking?.code ? ` · ${booking.code}` : ''}
        </Text>
        {REASONS.map((r) => {
          const on = reason === r.key;
          return (
            <Pressable
              key={r.key}
              onPress={() => setReason(r.key)}
              style={[
                styles.option,
                on && { borderColor: colors.ink, backgroundColor: colors.surfaceMuted },
              ]}
              accessibilityRole="radio"
              accessibilityState={{ selected: on }}
            >
              <Text style={styles.optLabel}>{r.label}</Text>
              <Text style={styles.optHint}>{r.hint}</Text>
            </Pressable>
          );
        })}
        {error ? <Text style={styles.error}>{error}</Text> : null}
        <Button
          title="Send"
          onPress={send}
          loading={busy}
          style={[styles.btn, !reason && { opacity: 0.5 }]}
        />
      </View>
    </BottomSheet>
  );
}

function getStyles(colors) {
  return StyleSheet.create({
    body: { padding: SPACING.lg, gap: SPACING.sm },
    title: { ...FONTS.heading, fontSize: 18, color: colors.ink },
    sub: { ...FONTS.body, fontSize: 14, color: colors.textMuted, marginBottom: SPACING.xs },
    option: {
      borderWidth: 1,
      borderColor: colors.divider,
      borderRadius: RADIUS.md,
      padding: SPACING.md,
      gap: 2,
    },
    optLabel: { ...FONTS.semibold, fontSize: 15, color: colors.ink },
    optHint: { ...FONTS.body, fontSize: 13, color: colors.textMuted },
    error: { ...FONTS.semibold, fontSize: 13, color: colors.error },
    btn: { marginTop: SPACING.sm },
  });
}
