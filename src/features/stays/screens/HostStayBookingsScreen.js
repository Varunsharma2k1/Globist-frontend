import React, { useCallback, useState } from 'react';
import { View, Text, FlatList, Alert, StyleSheet } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import Header from '../../../components/Header';
import Skeleton from '../../../components/Skeleton';
import ChipRow from '../../agency/components/ChipRow';
import { useTheme } from '../../../hooks/useTheme';
import {
  getStayGuests,
  cancelStayGuest,
  disputeStayGuest,
  getStayGuestProof,
  prettyDay,
} from '../../../api/stays';
import AgencyBookingActions from '../../agency/components/AgencyBookingActions';
import DisputeSheet from '../../agency/components/DisputeSheet';
import PostPhotoViewer from '../../communities/components/PostPhotoViewer';
import { refundLine } from '../utils/stayPolicy';
import { apiMessage } from '../../../api/agencyPortal';
import EmptyNote from '../../regionHub/components/EmptyNote';
import { SPACING, RADIUS, FONTS } from '../../../theme';
import { inr } from '../utils/stayForm';

const SCOPES = ['upcoming', 'past', 'cancelled'];
const LABEL = { upcoming: 'Upcoming', past: 'Past', cancelled: 'Cancelled' };
const NOTE = {
  requested: 'Beds held. Waiting for them to pay you on WhatsApp.',
  disputed: 'Under review by TripTape. No points move until it is decided.',
  expired: 'Expired: they never confirmed payment.',
};
/** Paid outside the app (WhatsApp): the host refunds directly, not us. */
const direct = (b) => b.status === 'requested' || b.payment?.provider === 'none';

/** Who's staying: guest, property, dates, amount, plus message / screenshot / report / cancel. */
export default function HostStayBookingsScreen({ navigation }) {
  const { colors } = useTheme();
  const [scope, setScope] = useState('upcoming');
  const [rows, setRows] = useState(null);
  const [error, setError] = useState(null);
  const [disputing, setDisputing] = useState(null);
  const [proofUrl, setProofUrl] = useState(null);

  const load = useCallback(async () => {
    setRows(null);
    try {
      setRows(await getStayGuests(scope));
      setError(null);
    } catch (e) {
      setError(apiMessage(e));
    }
  }, [scope]);
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const cancel = (b) =>
    Alert.alert(
      'Cancel this booking?',
      direct(b)
        ? `${b.user?.name || 'The guest'} will be told. If they already paid you, refund them directly. The beds go back on sale.`
        : `${b.user?.name || 'The guest'} gets a full refund of ${inr(b.totalAmount)} and will be told. The beds go back on sale.`,
      [
        { text: 'Keep it', style: 'cancel' },
        {
          text: 'Cancel booking',
          style: 'destructive',
          onPress: () =>
            cancelStayGuest(b._id).then(load, (e) =>
              Alert.alert('Could not cancel', apiMessage(e))
            ),
        },
      ]
    );

  const showProof = async (b) => {
    try {
      setProofUrl(await getStayGuestProof(b._id));
    } catch (e) {
      Alert.alert('Screenshot', apiMessage(e));
    }
  };

  const row = ({ item: b }) => (
    <View style={[styles.card, { backgroundColor: colors.surfaceMuted }]}>
      <Text style={[styles.name, { color: colors.text }]} numberOfLines={1}>
        {b.user?.name || 'Guest'} · {b.stay?.name || 'Property'}
      </Text>
      <Text style={[styles.meta, { color: colors.textMuted }]}>
        {`${prettyDay(b.checkIn)} → ${prettyDay(b.checkOut)} · ${b.nights} ${b.nights === 1 ? 'night' : 'nights'}`}
      </Text>
      <Text style={[styles.meta, { color: colors.textMuted }]}>
        {`${b.units} × ${b.roomName} · ${b.guests} ${b.guests === 1 ? 'guest' : 'guests'} · ${inr(b.totalAmount)}`}
        {b.code ? ` · ${b.code}` : ''}
      </Text>
      {NOTE[b.status] || (b.confirmedBy === 'traveller' && b.status === 'confirmed') ? (
        <Text style={[styles.note, { color: colors.text }]}>
          {NOTE[b.status] || 'The guest says they paid you. Not true? Tap Report.'}
        </Text>
      ) : null}
      {scope === 'cancelled' ? (
        <Text style={[styles.meta, { color: colors.textMuted }]} numberOfLines={2}>
          {[
            b.cancelledBy === 'host' ? 'You cancelled' : 'Guest cancelled',
            b.cancelReason,
            refundLine(b.refund, b),
          ]
            .filter(Boolean)
            .join(' · ')}
        </Text>
      ) : null}
      <AgencyBookingActions
        booking={b}
        onMessage={(x) =>
          navigation.navigate('ChatThread', { userId: x.user?._id, title: x.user?.name })
        }
        onProof={showProof}
        onDispute={setDisputing}
        onCancel={cancel}
      />
    </View>
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Header title="Stay bookings" onBack={() => navigation.goBack()} />
      <View style={styles.tabs}>
        <ChipRow options={SCOPES} value={scope} onChange={setScope} format={(s) => LABEL[s]} />
      </View>
      {error && !rows ? (
        <EmptyNote text={error} />
      ) : !rows ? (
        <View style={styles.list}>
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} width="100%" height={78} style={styles.gap} />
          ))}
        </View>
      ) : (
        <FlatList
          // Render a few screens of rows, not the default 21 (smoother on Android).
          initialNumToRender={8}
          windowSize={7}
          data={rows}
          keyExtractor={(b) => b._id}
          renderItem={row}
          contentContainerStyle={styles.list}
          ItemSeparatorComponent={() => <View style={styles.gap} />}
          ListEmptyComponent={
            <EmptyNote text={`No ${LABEL[scope].toLowerCase()} stay bookings.`} />
          }
        />
      )}
      <DisputeSheet
        booking={disputing}
        send={disputeStayGuest}
        onClose={() => setDisputing(null)}
        onDone={load}
      />
      <PostPhotoViewer
        photos={proofUrl ? [proofUrl] : []}
        index={0}
        visible={Boolean(proofUrl)}
        onClose={() => setProofUrl(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  tabs: { paddingHorizontal: SPACING.md + 4, paddingTop: SPACING.sm },
  list: { padding: SPACING.md + 4, paddingBottom: SPACING.xxl },
  gap: { height: 10 },
  card: { padding: SPACING.md, borderRadius: RADIUS.md },
  name: { ...FONTS.semibold, fontSize: 15 },
  meta: { ...FONTS.body, fontSize: 13, marginTop: 3 },
  note: { ...FONTS.body, fontSize: 13, marginTop: 6 },
});
