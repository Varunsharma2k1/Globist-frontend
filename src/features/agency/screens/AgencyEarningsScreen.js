import React, { useCallback, useState } from 'react';
import { View, Text, FlatList, Pressable, RefreshControl, StyleSheet } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { ChevronRight } from 'lucide-react-native';
import Header from '../../../components/Header';
import Skeleton from '../../../components/Skeleton';
import { useTheme } from '../../../hooks/useTheme';
import { FONTS, SPACING, RADIUS } from '../../../theme';
import { getMyEarnings, apiMessage } from '../../../api/agencyPortal';
import { inr } from '../utils/portal';

/**
 * Agency earnings: total from every booking minus cancellations, this
 * month, and per trip. Tap a trip to see its bookings.
 */
export default function AgencyEarningsScreen({ navigation }) {
  const { colors } = useTheme();
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      setData(await getMyEarnings());
      setError(null);
    } catch (e) {
      setError(apiMessage(e, 'Could not load earnings'));
    }
  }, []);
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );
  const refresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const card = { backgroundColor: colors.surfaceMuted };
  const top = data ? (
    <View>
      <View style={[styles.hero, card]}>
        <Text style={[styles.label, { color: colors.textMuted }]}>Total earned</Text>
        <Text
          style={[styles.total, { color: colors.heading }]}
          adjustsFontSizeToFit
          numberOfLines={1}
        >
          {inr(data.total)}
        </Text>
        <Text style={[styles.note, { color: colors.textMuted }]}>
          From {data.bookings} {data.bookings === 1 ? 'booking' : 'bookings'}
          {data.cancelled ? ` · ${data.cancelled} cancelled, not counted` : ''}
        </Text>
      </View>
      <View style={[styles.month, card]}>
        <Text style={[styles.label, { color: colors.textMuted }]}>This month</Text>
        <Text style={[styles.monthValue, { color: colors.text }]}>{inr(data.thisMonth)}</Text>
      </View>
      {data.byTrip.length ? (
        <Text style={[styles.section, { color: colors.text }]}>By trip</Text>
      ) : null}
    </View>
  ) : null;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Header title="Earnings" onBack={navigation.goBack} />
      {!data && !error ? (
        <View style={styles.pad}>
          <Skeleton width="100%" height={130} radius={RADIUS.lg} />
          <Skeleton width="100%" height={64} radius={RADIUS.md} style={styles.gap} />
        </View>
      ) : (
        <FlatList
          // Render a few screens of rows, not the default 21 (smoother on Android).
          initialNumToRender={8}
          windowSize={7}
          data={data?.byTrip || []}
          keyExtractor={(r) => String(r.tripId)}
          ListHeaderComponent={top}
          contentContainerStyle={styles.pad}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}
          renderItem={({ item }) => (
            <Pressable
              onPress={() =>
                navigation.navigate('AgencyBookings', {
                  tripId: item.tripId,
                  tripName: item.name,
                })
              }
              style={({ pressed }) => [styles.row, card, pressed && { opacity: 0.6 }]}
              accessibilityRole="button"
            >
              <View style={styles.rowText}>
                <Text style={[styles.trip, { color: colors.text }]} numberOfLines={1}>
                  {item.name}
                </Text>
                <Text style={[styles.note, { color: colors.textMuted }]}>
                  {item.bookings} {item.bookings === 1 ? 'booking' : 'bookings'}
                </Text>
              </View>
              <Text style={[styles.amount, { color: colors.text }]}>{inr(item.amount)}</Text>
              <ChevronRight size={16} color={colors.textMuted} />
            </Pressable>
          )}
          ListEmptyComponent={
            <Text style={[styles.empty, { color: colors.textMuted }]}>
              {error || 'No earnings yet. They show up here once travellers book your trips.'}
            </Text>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  pad: { padding: SPACING.lg, gap: SPACING.sm },
  gap: { marginTop: SPACING.sm },
  hero: { borderRadius: RADIUS.lg, padding: SPACING.lg },
  label: { ...FONTS.semibold, fontSize: 13 },
  total: { ...FONTS.display, fontSize: 36, lineHeight: 44, marginTop: 4 },
  note: { ...FONTS.body, fontSize: 12.5, marginTop: 2 },
  month: {
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    marginTop: SPACING.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  monthValue: { ...FONTS.heading, fontSize: 18 },
  section: { ...FONTS.heading, fontSize: 17, marginTop: SPACING.lg, marginBottom: SPACING.xs },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
  },
  rowText: { flex: 1 },
  trip: { ...FONTS.semibold, fontSize: 15 },
  amount: { ...FONTS.heading, fontSize: 15 },
  empty: { ...FONTS.body, fontSize: 14, textAlign: 'center', marginTop: SPACING.xl },
});
