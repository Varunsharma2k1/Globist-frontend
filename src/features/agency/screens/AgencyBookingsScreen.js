import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  Pressable,
  RefreshControl,
  ActivityIndicator,
  Alert,
  StyleSheet,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MessageCircle } from 'lucide-react-native';
import Header from '../../../components/Header';
import Card from '../../../components/Card';
import Tag from '../../../components/Tag';
import { Image } from 'expo-image';
import { useTheme } from '../../../hooks/useTheme';
import { getMyBookings, cancelAgencyBooking, apiMessage } from '../../../api/agencyPortal';
import { BOOKING_STATUS, inr, shortDate } from '../utils/portal';
import { SPACING, LAYOUT, FONTS, RADIUS } from '../../../theme';

function Avatar({ uri, name, size, colors }) {
  const box = { width: size, height: size, borderRadius: size / 2 };
  if (uri) return <Image source={{ uri }} style={box} />;
  return (
    <View
      style={[
        box,
        { backgroundColor: colors.surfaceMuted, alignItems: 'center', justifyContent: 'center' },
      ]}
    >
      <Text style={{ ...FONTS.heading, color: colors.text }}>{(name || '?')[0].toUpperCase()}</Text>
    </View>
  );
}

const SCOPES = [
  { key: 'upcoming', label: 'Upcoming' },
  { key: 'past', label: 'Past' },
  { key: 'cancelled', label: 'Cancelled' },
];

/**
 * Agency accounts only: who booked, for which trip and date. Route params
 * { tripId?, tripName? } narrow it to one trip. Travellers can be messaged;
 * upcoming bookings can be called off (the traveller is notified).
 */
export default function AgencyBookingsScreen({ route, navigation }) {
  const { tripId, tripName } = route.params || {};
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const [scope, setScope] = useState('upcoming');
  const [rows, setRows] = useState(null);
  const [error, setError] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(
    async (s = scope) => {
      try {
        setRows(await getMyBookings(s, tripId));
        setError(null);
      } catch (e) {
        setError(apiMessage(e, 'Could not load bookings'));
      }
    },
    [scope, tripId]
  );

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const pick = (s) => {
    if (s === scope) return;
    setRows(null);
    setScope(s);
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const cancel = (b) =>
    Alert.alert(
      'Cancel this booking?',
      `${b.user?.name || 'The traveller'} will be told their ${b.trip?.name || 'trip'} booking is cancelled. Refund the payment from your payments dashboard.`,
      [
        { text: 'Keep', style: 'cancel' },
        {
          text: 'Cancel booking',
          style: 'destructive',
          onPress: async () => {
            try {
              await cancelAgencyBooking(b._id);
              load();
            } catch (e) {
              Alert.alert('Could not cancel', apiMessage(e));
            }
          },
        },
      ]
    );

  const message = (b) =>
    navigation.navigate('ChatThread', { userId: b.user?._id, title: b.user?.name });

  const total = (rows || []).reduce(
    (s, b) => s + (b.status === 'cancelled' ? 0 : b.totalAmount || 0),
    0
  );
  const people = (rows || []).reduce((s, b) => s + (b.adults || 0) + (b.children || 0), 0);

  const renderItem = ({ item: b }) => {
    const tag = BOOKING_STATUS[b.status] || BOOKING_STATUS.confirmed;
    const pax = (b.adults || 0) + (b.children || 0);
    const canCancel =
      ['pending', 'confirmed'].includes(b.status) && new Date(b.checkIn) > new Date();
    return (
      <Card>
        <View style={styles.rowTop}>
          <Avatar uri={b.user?.avatar} name={b.user?.name} size={36} colors={colors} />
          <View style={{ flex: 1 }}>
            <Text style={styles.name} numberOfLines={1}>
              {b.user?.name || 'Traveller'}
            </Text>
            <Text style={styles.meta} numberOfLines={1}>
              {b.trip?.name || 'Trip'}
            </Text>
          </View>
          <Tag label={tag.label} variant={tag.variant} />
        </View>
        <Text style={styles.detail}>
          {shortDate(b.checkIn)} · {pax} traveller{pax > 1 ? 's' : ''} · {inr(b.totalAmount)}
        </Text>
        <View style={styles.actions}>
          {b.user?._id ? (
            <Pressable style={styles.action} onPress={() => message(b)} accessibilityRole="button">
              <MessageCircle size={15} color={colors.ink} />
              <Text style={styles.actionText}>Message</Text>
            </Pressable>
          ) : null}
          {canCancel ? (
            <Pressable style={styles.action} onPress={() => cancel(b)} accessibilityRole="button">
              <Text style={[styles.actionText, { color: colors.error }]}>Cancel</Text>
            </Pressable>
          ) : null}
        </View>
      </Card>
    );
  };

  return (
    <View style={styles.container}>
      <Header title={tripName || 'Bookings'} onBack={() => navigation.goBack()} />
      <View style={styles.tabs}>
        {SCOPES.map((s) => (
          <Pressable
            key={s.key}
            onPress={() => pick(s.key)}
            style={[styles.tab, scope === s.key && { backgroundColor: colors.ink }]}
            accessibilityRole="tab"
            accessibilityState={{ selected: scope === s.key }}
          >
            <Text
              style={[
                styles.tabText,
                { color: scope === s.key ? colors.inkContrast : colors.text },
              ]}
            >
              {s.label}
            </Text>
          </Pressable>
        ))}
      </View>
      {rows === null && !error ? (
        <ActivityIndicator style={{ marginTop: SPACING.xl }} color={colors.ink} />
      ) : (
        <FlatList
          data={rows || []}
          keyExtractor={(b) => String(b._id)}
          renderItem={renderItem}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          contentContainerStyle={[styles.content, { paddingBottom: SPACING.lg + insets.bottom }]}
          ListHeaderComponent={
            rows?.length && scope !== 'cancelled' ? (
              <Text style={styles.summary}>
                {rows.length} booking{rows.length > 1 ? 's' : ''} · {people} travellers ·{' '}
                {inr(total)}
              </Text>
            ) : null
          }
          ListEmptyComponent={
            <Text style={styles.empty}>
              {error ||
                (scope === 'upcoming'
                  ? 'No upcoming bookings yet. Live trips show up in Explore for travellers to book.'
                  : `No ${scope} bookings.`)}
            </Text>
          }
        />
      )}
    </View>
  );
}

function getStyles(colors) {
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    tabs: {
      flexDirection: 'row',
      gap: SPACING.sm,
      paddingHorizontal: SPACING.lg,
      paddingTop: SPACING.sm,
    },
    tab: {
      paddingHorizontal: SPACING.md,
      paddingVertical: SPACING.sm - 2,
      borderRadius: RADIUS.pill,
      backgroundColor: colors.surfaceMuted,
    },
    tabText: { ...FONTS.semibold, fontSize: 13 },
    content: {
      padding: SPACING.lg,
      width: '100%',
      maxWidth: LAYOUT.contentMaxWidth,
      alignSelf: 'center',
    },
    summary: { ...FONTS.body, fontSize: 14, color: colors.textMuted, marginBottom: SPACING.md },
    rowTop: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
    name: { ...FONTS.heading, fontSize: 15, color: colors.text },
    meta: { ...FONTS.body, fontSize: 13, color: colors.textMuted },
    detail: { ...FONTS.body, fontSize: 13, color: colors.text, marginTop: SPACING.sm },
    actions: { flexDirection: 'row', gap: SPACING.md, marginTop: SPACING.sm },
    action: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 4 },
    actionText: { ...FONTS.semibold, fontSize: 13, color: colors.ink },
    empty: {
      ...FONTS.body,
      fontSize: 14,
      color: colors.textMuted,
      textAlign: 'center',
      marginTop: SPACING.xl,
    },
  });
}
