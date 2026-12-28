import React, { useState } from 'react';
import { View, Text, ScrollView, StyleSheet, Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CheckCircle2, Clock3 } from 'lucide-react-native';
import Header from '../../../components/Header';
import Button from '../../../components/Button';
import Card from '../../../components/Card';
import { useTheme } from '../../../hooks/useTheme';
import { SPACING, FONTS, LAYOUT } from '../../../theme';
import { formatDay } from '../utils/departures';
import MarkPaidSheet from './MarkPaidSheet';
import { holdLeft, openWhatsapp } from '../utils/whatsapp';
import { cancelMyBooking } from '../../../api/trips';
import InviteGroupButton from './InviteGroupButton';
import RequestSteps from './RequestSteps';

const inr = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;

/**
 * After "Request on WhatsApp": the seats are held, the chat with the agency
 * is ready, and "I've paid" confirms it. Booking happens between the
 * traveller and the agency; TripTape never takes the money.
 */
export default function BookingRequestView({ request, trip, onViewTrips, onGoHome }) {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const insets = useSafeAreaInsets();
  const [booking, setBooking] = useState(request.booking);
  const [paying, setPaying] = useState(null);
  const agencyName = booking.agency?.name || trip?.agency?.name || 'the agency';
  const confirmed = booking.status === 'confirmed';

  const cancelRequest = () =>
    Alert.alert('Cancel this request?', 'Your held seats go back on sale.', [
      { text: 'Keep it', style: 'cancel' },
      {
        text: 'Cancel request',
        style: 'destructive',
        onPress: async () => {
          try {
            await cancelMyBooking(booking._id);
            onViewTrips();
          } catch (e) {
            Alert.alert('Could not cancel', e?.response?.data?.message || 'Try again.');
          }
        },
      },
    ]);

  const rows = [
    ['Booking code', booking.code],
    ['Departs', formatDay(booking.checkIn)],
    ['Travellers', String((booking.adults || 0) + (booking.children || 0))],
    ['Pay the agency', inr(booking.totalAmount)],
  ];

  return (
    <View style={styles.container}>
      <Header title={confirmed ? 'Booking confirmed' : 'Request sent'} />
      <ScrollView
        contentContainerStyle={[styles.body, { paddingBottom: SPACING.xl + insets.bottom }]}
      >
        <View
          style={[
            styles.icon,
            { backgroundColor: confirmed ? colors.successBg : colors.surfaceMuted },
          ]}
        >
          {confirmed ? (
            <CheckCircle2 size={40} color={colors.success} strokeWidth={1.5} />
          ) : (
            <Clock3 size={40} color={colors.ink} strokeWidth={1.5} />
          )}
        </View>
        <Text style={styles.title}>
          {confirmed ? 'You’re going! 🎒' : `Seats held · ${holdLeft(booking.holdExpiresAt)}`}
        </Text>
        <Text style={styles.sub}>
          {confirmed
            ? `${agencyName} has been told you paid.`
            : `Chat with ${agencyName} on WhatsApp, pay them directly, then tap “I’ve paid”.`}
        </Text>

        <Card style={styles.card}>
          <Text style={styles.trip} numberOfLines={2}>
            {booking.trip?.name || trip?.name || trip?.title}
          </Text>
          {rows.map(([label, value]) => (
            <View key={label} style={styles.row}>
              <Text style={styles.rowLabel}>{label}</Text>
              <Text style={styles.rowVal}>{value}</Text>
            </View>
          ))}
        </Card>

        {!confirmed ? <RequestSteps agencyName={agencyName} /> : null}

        {!confirmed && request.whatsappUrl ? (
          <Button
            title="Open WhatsApp"
            onPress={() => openWhatsapp(request.whatsappUrl)}
            style={styles.btn}
          />
        ) : null}
        {!confirmed ? (
          <Button
            title="I’ve paid"
            variant="outline"
            onPress={() => setPaying({ bookingId: booking._id, agencyName, code: booking.code })}
            style={styles.btn}
          />
        ) : null}
        {(booking.adults || 0) + (booking.children || 0) > 1 ? (
          <InviteGroupButton
            bookingId={booking._id}
            tripName={booking.trip?.name || trip?.name}
            style={styles.btn}
          />
        ) : null}
        <Button
          title="View in My bookings"
          variant={confirmed ? 'primary' : 'outline'}
          onPress={onViewTrips}
          style={styles.btn}
        />
        {confirmed ? (
          <Text style={styles.next}>
            On the trip day, open My bookings and tap Check in. Post a tape after your trip to earn
            points.
          </Text>
        ) : (
          <Button
            title="Cancel request"
            variant="outline"
            onPress={cancelRequest}
            style={styles.btn}
          />
        )}
        {confirmed ? (
          <Button title="Back to Home" variant="outline" onPress={onGoHome} style={styles.btn} />
        ) : null}
      </ScrollView>
      <MarkPaidSheet
        target={paying}
        onClose={() => setPaying(null)}
        onPaid={(b) =>
          setBooking((prev) => ({ ...prev, ...b, trip: prev.trip, agency: prev.agency }))
        }
      />
    </View>
  );
}

function getStyles(colors) {
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    body: {
      alignItems: 'center',
      padding: SPACING.lg,
      width: '100%',
      maxWidth: LAYOUT.contentMaxWidth,
      alignSelf: 'center',
    },
    icon: {
      width: 88,
      height: 88,
      borderRadius: 44,
      justifyContent: 'center',
      alignItems: 'center',
      marginTop: SPACING.lg,
      marginBottom: SPACING.md,
    },
    title: {
      ...FONTS.heading,
      fontSize: 18,
      lineHeight: 23,
      color: colors.ink,
      textAlign: 'center',
    },
    sub: {
      ...FONTS.body,
      fontSize: 14,
      lineHeight: 20,
      color: colors.textMuted,
      marginTop: SPACING.xs,
      textAlign: 'center',
    },
    card: { width: '100%', marginTop: SPACING.lg },
    trip: { ...FONTS.heading, fontSize: 15, color: colors.ink, marginBottom: SPACING.xs },
    row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6 },
    rowLabel: { ...FONTS.body, fontSize: 14, lineHeight: 19, color: colors.textMuted },
    rowVal: { ...FONTS.semibold, fontSize: 14, lineHeight: 19, color: colors.ink },
    btn: { width: '100%', marginTop: SPACING.sm },
    next: {
      ...FONTS.body,
      fontSize: 14,
      lineHeight: 20,
      color: colors.textMuted,
      textAlign: 'center',
      marginVertical: SPACING.md,
    },
  });
}
