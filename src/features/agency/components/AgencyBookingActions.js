import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { MessageCircle, Image as ImageIcon, Flag } from 'lucide-react-native';
import { useTheme } from '../../../hooks/useTheme';
import { SPACING, FONTS } from '../../../theme';

const DISPUTE_DAYS = 7;
const DAY = 86400000;

/** Can the agency still object to this booking? (until 7 days after the trip) */
export const canDispute = (b, now = Date.now()) =>
  ['requested', 'confirmed', 'completed'].includes(b.status) &&
  new Date(b.checkOut || b.checkIn).getTime() + DISPUTE_DAYS * DAY > now;

/** One booking's buttons: message, screenshot, report a problem, cancel. */
export default function AgencyBookingActions({ booking: b, onMessage, onProof, onDispute, onCancel }) {
  const { colors } = useTheme();
  const canCancel =
    ['pending', 'confirmed', 'requested'].includes(b.status) && new Date(b.checkIn) > new Date();
  const items = [
    b.user?._id && { key: 'msg', label: 'Message', Icon: MessageCircle, on: onMessage },
    b.paymentProof?.attached && { key: 'proof', label: 'Screenshot', Icon: ImageIcon, on: onProof },
    canDispute(b) && { key: 'dispute', label: 'Report', Icon: Flag, on: onDispute },
    canCancel && { key: 'cancel', label: 'Cancel', danger: true, on: onCancel },
  ].filter(Boolean);
  return (
    <View style={styles.actions}>
      {items.map(({ key, label, Icon, on, danger }) => (
        <Pressable
          key={key}
          style={styles.action}
          onPress={() => on(b)}
          accessibilityRole="button"
          accessibilityLabel={label}
        >
          {Icon ? <Icon size={15} color={colors.ink} /> : null}
          <Text style={[styles.text, { color: danger ? colors.error : colors.ink }]}>{label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.md, marginTop: SPACING.sm },
  action: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 4 },
  text: { ...FONTS.semibold, fontSize: 13 },
});
