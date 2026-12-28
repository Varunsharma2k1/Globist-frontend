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
import Header from '../../../components/Header';
import Card from '../../../components/Card';
import Tag from '../../../components/Tag';
import Avatar from '../../../components/Avatar';
import { useTheme } from '../../../hooks/useTheme';
import {
  getMyBookings,
  cancelAgencyBooking,
  getAgencyPaymentProof,
  apiMessage,
} from '../../../api/agencyPortal';
import AgencyBookingActions from '../components/AgencyBookingActions';
import DisputeSheet from '../components/DisputeSheet';
import PostPhotoViewer from '../../communities/components/PostPhotoViewer';
import { BOOKING_STATUS, inr, shortDate } from '../utils/portal';
import { SPACING, LAYOUT, FONTS, RADIUS } from '../../../theme';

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
  const [disputing, setDisputing] = useState(null);
  const [proofUrl, setProofUrl] = useState(null);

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
      `${b.user?.name || 'The traveller'} will be told their ${b.trip?.name || 'trip'} booking is cancelled. If they already paid you, refund them directly.`,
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

  const showProof = async (b) => {
    try {
      setProofUrl(await getAgencyPaymentProof(b._id));
    } catch (e) {
      Alert.alert('Screenshot', apiMessage(e));
    }
  };

  const message = (b) =>
    navigation.navigate('ChatThread', { userId: b.user?._id, title: b.user?.name });

  const total = (rows || []).reduce(
    (s, b) => s + (['confirmed', 'completed'].includes(b.status) ? b.totalAmount || 0 : 0),
    0
  );
  const people = (rows || []).reduce((s, b) => s + (b.adults || 0) + (b.children || 0), 0);

  const renderItem = ({ item: b }) => {
    const tag = BOOKING_STATUS[b.status] || BOOKING_STATUS.confirmed;
    const pax = (b.adults || 0) + (b.children || 0);
    return (
      <Card>
        <View style={styles.rowTop}>
          <Avatar uri={b.user?.avatar} size={36} />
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
          {b.code ? ` · ${b.code}` : ''}
        </Text>
        {b.status === 'requested' ? (
          <Text style={styles.meta}>Seats held. Waiting for them to pay you on WhatsApp.</Text>
        ) : b.confirmedBy === 'traveller' && b.status === 'confirmed' ? (
          <Text style={styles.meta}>The traveller says they paid you. Not true? Tap Report.</Text>
        ) : null}
        <AgencyBookingActions
          booking={b}
          onMessage={message}
          onProof={showProof}
          onDispute={setDisputing}
          onCancel={cancel}
        />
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
          // Render a few screens of rows, not the default 21 (smoother on Android).
          initialNumToRender={8}
          windowSize={7}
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
      <DisputeSheet booking={disputing} onClose={() => setDisputing(null)} onDone={() => load()} />
      <PostPhotoViewer
        photos={proofUrl ? [proofUrl] : []}
        index={0}
        visible={Boolean(proofUrl)}
        onClose={() => setProofUrl(null)}
      />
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
    empty: {
      ...FONTS.body,
      fontSize: 14,
      color: colors.textMuted,
      textAlign: 'center',
      marginTop: SPACING.xl,
    },
  });
}
