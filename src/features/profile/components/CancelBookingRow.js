import React from 'react';
import { Text, Pressable, ActivityIndicator, StyleSheet } from 'react-native';
import { useCancelBooking } from '../hooks/useCancelBooking';
import { useTripLedger } from '../../../hooks/useTripLedger';
import { useTheme } from '../../../hooks/useTheme';
import { SPACING, FONTS, FONT_SIZE } from '../../../theme';

/**
 * "Cancel booking" for a traveller's own invoice (My Trips row). Hidden once
 * the trip has started or is already cancelled; the hook shows the agency's
 * policy and asks before cancelling.
 */
export default function CancelBookingRow({ booking }) {
  const { colors } = useTheme();
  const { myBookings } = useTripLedger();
  const cancelling = useCancelBooking();
  if (!booking || booking.cancelled) return null;

  // Read the live ledger entry so the row disappears right after cancelling.
  const lb = booking.ledgerBooking
    ? myBookings.find((b) => b._id === booking.ledgerBooking._id) || booking.ledgerBooking
    : null;
  const target = {
    ledgerId: lb?._id,
    serverId: lb ? lb.backendId : booking._id,
    startDate: lb ? lb.startDate : booking.travelDate,
    status: lb ? lb.status : booking.bookingStatus,
    trip: booking.trip,
  };
  if (!cancelling.canCancel(target)) return null;

  const busy = cancelling.busy === (target.ledgerId || target.serverId);
  return (
    <Pressable
      onPress={() => cancelling.cancel(target)}
      disabled={Boolean(cancelling.busy)}
      accessibilityRole="button"
      accessibilityLabel="Cancel booking"
      style={styles.row}
    >
      {busy ? (
        <ActivityIndicator color={colors.error} />
      ) : (
        <Text style={[styles.text, { color: colors.error }]}>Cancel booking</Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { marginTop: SPACING.md, paddingVertical: SPACING.sm + SPACING.xs, alignItems: 'center' },
  text: { ...FONTS.semibold, fontSize: FONT_SIZE.body },
});
