import React, { useState } from 'react';
import { View, Text, Alert, StyleSheet } from 'react-native';
import Button from '../../../components/Button';
import { useTheme } from '../../../hooks/useTheme';
import { getStayWhatsapp, cancelMyStay, isoDay } from '../../../api/stays';
import { apiMessage } from '../../../api/agencyPortal';
import MarkPaidSheet from '../../booking/components/MarkPaidSheet';
import { openWhatsapp, holdLeft } from '../../booking/utils/whatsapp';
import { checkInNow } from '../../booking/checkIn';
import { SPACING, FONTS, RADIUS } from '../../../theme';

/**
 * A stay booked through WhatsApp: waiting for payment (chat, "I've paid",
 * cancel), check in on arrival, or under review. Nothing for other bookings.
 */
export default function StayWhatsAppCard({ b, onChange }) {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const [paying, setPaying] = useState(null);
  const [busy, setBusy] = useState(false);
  const host = b.host?.name || 'the host';
  const today = isoDay(new Date());
  const canCheckIn =
    b.status === 'confirmed' && b.checkIn <= today && today <= b.checkOut && !b.myCheckin?.passed;

  const chat = async () => {
    try {
      openWhatsapp(await getStayWhatsapp(b._id));
    } catch (e) {
      Alert.alert('WhatsApp', apiMessage(e));
    }
  };
  const cancel = () =>
    Alert.alert('Cancel this request?', 'Your held beds go back on sale.', [
      { text: 'Keep it', style: 'cancel' },
      {
        text: 'Cancel request',
        style: 'destructive',
        onPress: async () => {
          try {
            await cancelMyStay(b._id, {});
            onChange?.();
          } catch (e) {
            Alert.alert('Could not cancel', apiMessage(e));
          }
        },
      },
    ]);
  const checkIn = async () => {
    setBusy(true);
    try {
      const { passed } = await checkInNow(b._id, 'stay');
      Alert.alert(
        passed ? 'Checked in ✓' : 'Not quite there yet',
        passed
          ? 'Enjoy your stay! Post a tape after it to earn points.'
          : `You don’t seem to be at ${b.stay?.name || 'the stay'} yet.`
      );
      onChange?.();
    } catch (e) {
      Alert.alert('Check in', e.message);
    } finally {
      setBusy(false);
    }
  };

  let body = null;
  if (b.status === 'requested') {
    const left = holdLeft(b.holdExpiresAt);
    body = (
      <>
        <Text style={styles.title}>Beds held{left ? ` · ${left}` : ''}</Text>
        <Text style={styles.text}>
          Chat with {host} on WhatsApp, pay them directly, then tap “I’ve paid”.
          {b.code ? ` Ref ${b.code}.` : ''}
        </Text>
        <Button title="Open WhatsApp" onPress={chat} style={styles.btn} />
        <Button
          title="I’ve paid"
          variant="outline"
          onPress={() =>
            setPaying({ bookingId: b._id, agencyName: host, code: b.code, kind: 'stay' })
          }
          style={styles.btn}
        />
        <Button title="Cancel request" variant="outline" onPress={cancel} style={styles.btn} />
      </>
    );
  } else if (canCheckIn) {
    body = (
      <>
        <Text style={styles.title}>You’ve arrived?</Text>
        <Text style={styles.text}>Check in so the points from your tape unlock on their own.</Text>
        <Button title="Check in" onPress={checkIn} loading={busy} style={styles.btn} />
      </>
    );
  } else if (b.status === 'disputed') {
    body = (
      <Text style={styles.text}>{host} asked us to look at this booking. We’ll be in touch.</Text>
    );
  } else if (b.status === 'expired') {
    body = (
      <Text style={styles.text}>
        This request expired before it was paid. Book again to hold beds.
      </Text>
    );
  }
  if (!body) return null;
  return (
    <View style={styles.card}>
      {body}
      <MarkPaidSheet target={paying} onClose={() => setPaying(null)} onPaid={() => onChange?.()} />
    </View>
  );
}

function getStyles(colors) {
  return StyleSheet.create({
    card: {
      backgroundColor: colors.surfaceMuted,
      borderRadius: RADIUS.md,
      padding: SPACING.md,
      marginTop: SPACING.md,
      gap: SPACING.xs,
    },
    title: { ...FONTS.heading, fontSize: 16, color: colors.ink },
    text: { ...FONTS.body, fontSize: 14, lineHeight: 20, color: colors.text },
    btn: { marginTop: SPACING.sm },
  });
}
