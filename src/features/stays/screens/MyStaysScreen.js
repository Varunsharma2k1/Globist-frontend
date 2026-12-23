import React, { useCallback, useState } from 'react';
import { View, Text, FlatList, Pressable, RefreshControl, StyleSheet } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Image } from 'expo-image';
import { BedDouble } from 'lucide-react-native';
import Header from '../../../components/Header';
import Skeleton from '../../../components/Skeleton';
import { useTheme } from '../../../hooks/useTheme';
import { getMyStayBookings, prettyDay, stayStatus, stayTapeParams } from '../../../api/stays';
import { rewardLabel } from '../../wallet/utils/rewards';
import { refundLine } from '../utils/stayPolicy';
import { apiMessage } from '../../../api/agencyPortal';
import EmptyNote from '../../regionHub/components/EmptyNote';
import { SPACING, RADIUS, FONTS } from '../../../theme';
import { inr } from '../utils/stayForm';

/** My hostel/stay bookings, newest first. Upcoming ones can be cancelled before check-in day. */
export default function MyStaysScreen({ navigation }) {
  const { colors } = useTheme();
  const [rows, setRows] = useState(null);
  const [error, setError] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      setRows(await getMyStayBookings());
      setError(null);
    } catch (e) {
      setError(apiMessage(e));
    }
  }, []);
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const statusOf = (b) => stayStatus(b);

  const row = ({ item: b }) => {
    const status = statusOf(b);
    const canTape = b.tape?.open && !b.tape.posted && !b.tape.used && status !== 'Cancelled';
    return (
      <Pressable
        onPress={() => navigation.navigate('StayBooking', { bookingId: b._id, booking: b })}
        style={[styles.card, { backgroundColor: colors.surfaceMuted }]}
        accessibilityRole="button"
        accessibilityHint="Opens booking details, refunds and cancelling"
      >
        <View style={[styles.photo, { backgroundColor: colors.surface }]}>
          {b.stay?.photos?.[0] ? (
            <Image
              transition={200}
              source={b.stay.photos[0]}
              style={StyleSheet.absoluteFill}
              contentFit="cover"
            />
          ) : (
            <BedDouble size={22} color={colors.textMuted} />
          )}
        </View>
        <View style={styles.copy}>
          <Text style={[styles.name, { color: colors.text }]} numberOfLines={1}>
            {b.stay?.name || 'Stay'}
          </Text>
          <Text style={[styles.meta, { color: colors.textMuted }]}>
            {`${prettyDay(b.checkIn)} → ${prettyDay(b.checkOut)} · ${b.nights} ${b.nights === 1 ? 'night' : 'nights'}`}
          </Text>
          <Text style={[styles.meta, { color: colors.textMuted }]} numberOfLines={1}>
            {`${b.units} × ${b.roomName} · ${inr(b.totalAmount)}`}
          </Text>
          <Text
            style={[styles.status, { color: status === 'Cancelled' ? colors.error : colors.text }]}
          >
            {[
              status,
              b.tape?.posted && 'Tape posted',
              status === 'Cancelled' && refundLine(b.refund, b),
            ]
              .filter(Boolean)
              .join(' · ')}
          </Text>
          {canTape ? (
            <Pressable
              onPress={() => navigation.navigate('PostReel', stayTapeParams(b))}
              style={[styles.tape, { backgroundColor: colors.ink }]}
              accessibilityRole="button"
              hitSlop={6}
            >
              <Text style={[styles.tapeText, { color: colors.inkContrast }]}>
                {`Post tape & earn ${rewardLabel(b.tape.reward)}`}
              </Text>
            </Pressable>
          ) : null}
        </View>
      </Pressable>
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Header title="My stays" onBack={() => navigation.goBack()} />
      {error && !rows ? (
        <EmptyNote text={error} />
      ) : !rows ? (
        <View style={styles.list}>
          {[0, 1].map((i) => (
            <Skeleton key={i} width="100%" height={96} style={styles.gap} />
          ))}
        </View>
      ) : (
        <FlatList
          // Render a few screens of rows, not the default 21 (smoother on Android).
          initialNumToRender={6}
          windowSize={7}
          data={rows}
          keyExtractor={(b) => b._id}
          renderItem={row}
          contentContainerStyle={styles.list}
          ItemSeparatorComponent={() => <View style={styles.gap} />}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={async () => {
                setRefreshing(true);
                await load();
                setRefreshing(false);
              }}
            />
          }
          ListHeaderComponent={
            rows.length ? (
              <Text style={[styles.hint, { color: colors.textMuted }]}>
                {rows.some((b) => statusOf(b) === 'Upcoming')
                  ? 'Tap a stay for its details, invoice and cancellation options.'
                  : 'Tap a stay for its details, invoice and refunds.'}
              </Text>
            ) : null
          }
          ListEmptyComponent={
            <EmptyNote text="No stays yet. Open a state and look for “Hostels & stays” to book a bed or room." />
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  list: { padding: SPACING.md + 4, paddingBottom: SPACING.xxl },
  gap: { height: 10 },
  card: { flexDirection: 'row', padding: SPACING.sm + 2, borderRadius: RADIUS.md },
  photo: {
    width: 72,
    height: 72,
    borderRadius: RADIUS.sm,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  copy: { flex: 1, marginLeft: SPACING.md },
  name: { ...FONTS.semibold, fontSize: 16 },
  meta: { ...FONTS.body, fontSize: 13, marginTop: 2 },
  status: { ...FONTS.semibold, fontSize: 12, marginTop: 4 },
  hint: { ...FONTS.body, fontSize: 12, marginBottom: SPACING.sm },
  tape: {
    alignSelf: 'flex-start',
    borderRadius: RADIUS.pill,
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginTop: SPACING.sm,
  },
  tapeText: { ...FONTS.semibold, fontSize: 12 },
});
