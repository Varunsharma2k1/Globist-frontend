import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  Pressable,
  RefreshControl,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Plus, Users, CalendarDays, ChevronRight } from 'lucide-react-native';
import Header from '../../../components/Header';
import Card from '../../../components/Card';
import Tag from '../../../components/Tag';
import Button from '../../../components/Button';
import { useTheme } from '../../../hooks/useTheme';
import { getMyTrips, apiMessage } from '../../../api/agencyPortal';
import { TRIP_STATUS, inr, shortDate, cap } from '../utils/portal';
import { SPACING, LAYOUT, FONTS, RADIUS } from '../../../theme';

/** Agency accounts only: every trip the agency has (draft, live, paused) with seats booked. */
export default function AgencyPackagesScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const [trips, setTrips] = useState(null);
  const [error, setError] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      setTrips(await getMyTrips());
      setError(null);
    } catch (e) {
      setError(apiMessage(e, 'Could not load your trips'));
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const live = (trips || []).filter((t) => t.status === 'live').length;

  const renderItem = ({ item: t }) => {
    const tag = TRIP_STATUS[t.status] || TRIP_STATUS.live;
    return (
      <Card onPress={() => navigation.navigate('AgencyTripEditor', { tripId: t._id })}>
        <View style={styles.rowTop}>
          <Text style={styles.name} numberOfLines={1}>
            {t.name}
          </Text>
          <Tag label={tag.label} variant={tag.variant} />
        </View>
        <Text style={styles.meta}>
          {inr(t.pricePerPerson)} / person · {t.duration} day{t.duration > 1 ? 's' : ''} ·{' '}
          {cap(t.difficulty)}
        </Text>
        <View style={styles.rowBottom}>
          <Pressable
            style={styles.pill}
            onPress={() =>
              navigation.navigate('AgencyBookings', { tripId: t._id, tripName: t.name })
            }
            accessibilityRole="button"
            accessibilityLabel={`${t.upcomingSeats} seats booked on ${t.name}`}
          >
            <Users size={14} color={colors.text} />
            <Text style={styles.pillText}>
              {t.upcomingSeats} booked{t.groupSize?.max ? ` / ${t.groupSize.max}` : ''}
            </Text>
          </Pressable>
          <View style={styles.pillGhost}>
            <CalendarDays size={14} color={colors.textMuted} />
            <Text style={styles.metaSmall}>
              {t.nextSlot ? shortDate(t.nextSlot) : 'No date set'}
            </Text>
          </View>
          <ChevronRight size={16} color={colors.textMuted} style={{ marginLeft: 'auto' }} />
        </View>
      </Card>
    );
  };

  return (
    <View style={styles.container}>
      <Header
        title="My trips"
        onBack={() => navigation.goBack()}
        rightElement={
          <Pressable
            onPress={() => navigation.navigate('AgencyTripEditor')}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel="Add a trip"
          >
            <Plus size={22} color={colors.ink} />
          </Pressable>
        }
      />
      {trips === null && !error ? (
        <ActivityIndicator style={{ marginTop: SPACING.xl }} color={colors.ink} />
      ) : (
        <FlatList
          // Render a few screens of rows, not the default 21 (smoother on Android).
          initialNumToRender={6}
          windowSize={7}
          data={trips || []}
          keyExtractor={(t) => String(t._id)}
          renderItem={renderItem}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          contentContainerStyle={[styles.content, { paddingBottom: SPACING.lg + insets.bottom }]}
          ListHeaderComponent={
            trips?.length ? (
              <Text style={styles.summary}>
                {trips.length} trip{trips.length > 1 ? 's' : ''} · {live} live
              </Text>
            ) : null
          }
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text style={styles.emptyTitle}>{error || 'No trips yet'}</Text>
              {!error && (
                <Text style={styles.emptyBody}>
                  Add your first trip: price, days, itinerary and what’s included.
                </Text>
              )}
              <Button
                title={error ? 'Try again' : 'Add a trip'}
                onPress={error ? load : () => navigation.navigate('AgencyTripEditor')}
                style={{ marginTop: SPACING.md }}
              />
            </View>
          }
        />
      )}
    </View>
  );
}

function getStyles(colors) {
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    content: {
      padding: SPACING.lg,
      width: '100%',
      maxWidth: LAYOUT.contentMaxWidth,
      alignSelf: 'center',
    },
    summary: { ...FONTS.body, fontSize: 14, color: colors.textMuted, marginBottom: SPACING.md },
    rowTop: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: SPACING.sm,
    },
    name: { ...FONTS.heading, fontSize: 16, color: colors.text, flex: 1 },
    meta: { ...FONTS.body, fontSize: 13, color: colors.textMuted, marginTop: SPACING.xs },
    metaSmall: { ...FONTS.body, fontSize: 12, color: colors.textMuted },
    rowBottom: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: SPACING.sm,
      marginTop: SPACING.sm,
    },
    pill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      backgroundColor: colors.surfaceMuted,
      borderRadius: RADIUS.pill,
      paddingHorizontal: SPACING.sm,
      paddingVertical: 4,
    },
    pillText: { ...FONTS.semibold, fontSize: 12, color: colors.text },
    pillGhost: { flexDirection: 'row', alignItems: 'center', gap: 4 },
    empty: { alignItems: 'center', paddingTop: SPACING.xl },
    emptyTitle: { ...FONTS.heading, fontSize: 17, color: colors.text, textAlign: 'center' },
    emptyBody: {
      ...FONTS.body,
      fontSize: 14,
      color: colors.textMuted,
      textAlign: 'center',
      marginTop: SPACING.xs,
    },
  });
}
