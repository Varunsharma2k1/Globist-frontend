import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, ScrollView, Share, Pressable, StyleSheet } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import { BedDouble } from 'lucide-react-native';
import Header from '../../../components/Header';
import Button from '../../../components/Button';
import Skeleton from '../../../components/Skeleton';
import { useAuth } from '../../../hooks/useAuth';
import { useTheme } from '../../../hooks/useTheme';
import { getMyStayBooking, prettyDay, stayStatus } from '../../../api/stays';
import { apiMessage } from '../../../api/agencyPortal';
import EmptyNote from '../../regionHub/components/EmptyNote';
import { SPACING } from '../../../theme';
import { cap, inr } from '../utils/stayForm';
import StayBookingDetails from '../components/StayBookingDetails';
import StayInvoiceCard from '../components/StayInvoiceCard';
import StayTapePrompt from '../components/StayTapePrompt';
import StayCancellationCard from '../components/StayCancellationCard';
import CancelStaySheet from '../components/CancelStaySheet';
import StayPaymentCard from '../components/StayPaymentCard';
import StayWhatsAppCard from '../components/StayWhatsAppCard';
import { refundLine } from '../utils/stayPolicy';
import { getStyles } from '../components/stayBookingParts';

const TONE = {
  Upcoming: 'success',
  'Staying now': 'success',
  'Awaiting payment': 'muted',
  'Waiting for payment': 'muted',
  'Under review': 'muted',
  Expired: 'error',
  Completed: 'muted',
  Cancelled: 'error',
};

/**
 * One stay booking: what's booked (dates, times, room, address, rules) and its
 * invoice. Params: { bookingId, booking? } — a booking from My stays shows at
 * once while the full details load.
 */
export default function StayBookingScreen({ navigation, route }) {
  const { bookingId, booking: preview } = route.params || {};
  const { colors } = useTheme();
  const { user } = useAuth();
  const insets = useSafeAreaInsets();
  const [b, setB] = useState(preview || null);
  const [error, setError] = useState(null);
  const [cancelOpen, setCancelOpen] = useState(false);
  const styles = getStyles(colors);

  const load = useCallback(async () => {
    try {
      setB(await getMyStayBooking(bookingId));
      setError(null);
    } catch (e) {
      setError(apiMessage(e));
    }
  }, [bookingId]);
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  // A refund on its way settles within a minute or two (server job): follow it while open.
  const refundPending = ['initiated', 'processing'].includes(b?.refund?.status);
  useEffect(() => {
    if (!refundPending) return undefined;
    const t = setInterval(load, 20000);
    return () => clearInterval(t);
  }, [refundPending, load]);

  if (!b) {
    return (
      <View style={styles.container}>
        <Header title="Booking" onBack={navigation.goBack} />
        {error ? (
          <EmptyNote text={error} />
        ) : (
          <View style={styles.content}>
            <Skeleton width="100%" height={110} />
            <Skeleton width="100%" height={220} style={{ marginTop: SPACING.md }} />
            <Skeleton width="100%" height={200} style={{ marginTop: SPACING.md }} />
          </View>
        )}
      </View>
    );
  }

  const stay = b.stay || {};
  const status = stayStatus(b);
  const unit = b.roomKind === 'dorm' ? 'bed' : 'room';
  const units = `${b.units} ${unit}${b.units > 1 ? 's' : ''}`;
  const nights = `${b.nights} night${b.nights === 1 ? '' : 's'}`;
  const invoiceNo = b.invoiceNo || `ST-${String(b._id).slice(-8).toUpperCase()}`;
  const toneColor =
    TONE[status] === 'success'
      ? colors.success
      : TONE[status] === 'error'
        ? colors.error
        : colors.textMuted;
  const toneBg =
    TONE[status] === 'success'
      ? colors.successBg
      : TONE[status] === 'error'
        ? colors.errorBg
        : colors.surfaceMuted;

  const share = () =>
    Share.share({
      title: `Invoice ${invoiceNo}`,
      message: [
        `TripTape stay invoice ${invoiceNo}`,
        `${stay.name || 'Stay'}${b.host?.name ? ` · by ${b.host.name}` : ''}`,
        stay.address || stay.location,
        `Check-in: ${prettyDay(b.checkIn)}${stay.checkInTime ? `, from ${stay.checkInTime}` : ''}`,
        `Check-out: ${prettyDay(b.checkOut)}${stay.checkOutTime ? `, by ${stay.checkOutTime}` : ''}`,
        `${units} · ${b.roomName} · ${b.guests} guest${b.guests > 1 ? 's' : ''} · ${nights}`,
        `${inr(b.pricePerNight)} × ${units} × ${nights} = ${inr(b.baseAmount)}`,
        b.gstPercent ? `GST (${b.gstPercent}%): ${inr(b.taxAmount)}` : null,
        `Total: ${inr(b.totalAmount)}`,
        `Status: ${status}`,
        refundLine(b.refund, b),
      ]
        .filter(Boolean)
        .join('\n'),
    });

  return (
    <View style={styles.container}>
      <Header title="Your stay" onBack={navigation.goBack} />
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: SPACING.xl + insets.bottom }]}
      >
        {/* The stay */}
        <Pressable
          style={styles.hero}
          onPress={() => stay._id && navigation.navigate('Stay', { stayId: stay._id })}
          accessibilityRole="button"
          accessibilityHint="Opens the property page"
        >
          <View style={styles.photo}>
            {stay.photos?.[0] ? (
              <Image
                transition={200}
                source={stay.photos[0]}
                style={StyleSheet.absoluteFill}
                contentFit="cover"
              />
            ) : (
              <BedDouble size={24} color={colors.textMuted} />
            )}
          </View>
          <View style={styles.heroCopy}>
            <Text style={styles.name} numberOfLines={2}>
              {stay.name || 'Stay'}
            </Text>
            {stay.kind || b.host?.name ? (
              <Text style={styles.muted} numberOfLines={1}>
                {[stay.kind && cap(stay.kind), b.host?.name && `by ${b.host.name}`]
                  .filter(Boolean)
                  .join(' · ')}
              </Text>
            ) : null}
            <View style={[styles.pill, { backgroundColor: toneBg }]}>
              <Text style={[styles.pillText, { color: toneColor }]}>
                {status === 'Upcoming' ? 'Confirmed · Upcoming' : status}
              </Text>
            </View>
          </View>
        </Pressable>

        <StayPaymentCard b={b} onChange={load} />
        <StayWhatsAppCard b={b} onChange={load} />
        <StayTapePrompt b={b} navigation={navigation} />

        <StayBookingDetails b={b} styles={styles} colors={colors} />
        <StayInvoiceCard
          b={b}
          user={user}
          status={status}
          units={units}
          nights={nights}
          invoiceNo={invoiceNo}
          styles={styles}
          colors={colors}
        />

        <StayCancellationCard b={b} styles={styles} onCancel={() => setCancelOpen(true)} />

        <Button title="Share invoice" onPress={share} style={{ marginTop: SPACING.md }} />
      </ScrollView>
      <CancelStaySheet
        visible={cancelOpen}
        booking={b}
        onClose={() => setCancelOpen(false)}
        onCancelled={load}
      />
    </View>
  );
}
