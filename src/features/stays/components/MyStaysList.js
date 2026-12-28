import React, { useCallback, useMemo, useState } from 'react';
import { View, Text, FlatList, RefreshControl, StyleSheet } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useTheme } from '../../../hooks/useTheme';
import { getMyStayBookings, stayTapeParams } from '../../../api/stays';
import { apiMessage } from '../../../api/agencyPortal';
import EmptyNote from '../../regionHub/components/EmptyNote';
import TicketSkeleton from '../../profile/components/ticket/TicketSkeleton';
import { SPACING, FONTS } from '../../../theme';
import { toStayTicket } from '../utils/stayTicket';
import StayTicket from './StayTicket';

const GAP = SPACING.md + 2; // same spacing as the trip passes

/**
 * The Stays tab of My bookings: hostel/stay bookings as passes, newest
 * first. Tap one for its details, invoice and cancelling. Reloads whenever
 * the screen regains focus (back from a booking, a cancel or a tape).
 */
export default function MyStaysList({ navigation, contentStyle }) {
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

  const tickets = useMemo(() => (rows || []).map((b) => toStayTicket(b)), [rows]);

  const open = useCallback(
    (t) => navigation.navigate('StayBooking', { bookingId: t.booking._id, booking: t.booking }),
    [navigation]
  );
  const postTape = useCallback(
    (t) => navigation.navigate('PostReel', stayTapeParams(t.booking)),
    [navigation]
  );

  if (error && !rows) return <EmptyNote text={error} />;
  if (!rows)
    return (
      <View style={[styles.list, contentStyle, styles.gap]}>
        {[0, 1].map((i) => (
          <TicketSkeleton key={i} />
        ))}
      </View>
    );

  return (
    <FlatList
      initialNumToRender={6}
      windowSize={7}
      data={tickets}
      keyExtractor={(t) => t.key}
      renderItem={({ item }) => <StayTicket ticket={item} onOpen={open} onPostTape={postTape} />}
      contentContainerStyle={[styles.list, contentStyle]}
      ItemSeparatorComponent={Separator}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          tintColor={colors.textMuted}
          onRefresh={async () => {
            setRefreshing(true);
            await load();
            setRefreshing(false);
          }}
        />
      }
      ListHeaderComponent={
        tickets.length ? (
          <Text style={[styles.hint, { color: colors.textMuted }]}>
            {tickets.some((t) => t.kind === 'upcoming')
              ? 'Your stay passes. Tap one for details, invoice and cancelling.'
              : 'Your stay passes. Tap one for details, invoice and refunds.'}
          </Text>
        ) : null
      }
      ListEmptyComponent={
        <EmptyNote text="No stays yet. Open a state and look for “Hostels & stays” to book a bed or room." />
      }
    />
  );
}

const Separator = () => <View style={{ height: GAP }} />;

const styles = StyleSheet.create({
  list: { paddingHorizontal: SPACING.md, paddingTop: SPACING.sm, paddingBottom: SPACING.xxl },
  gap: { gap: GAP },
  hint: { ...FONTS.body, fontSize: 14, marginTop: SPACING.sm, marginBottom: SPACING.md },
});
