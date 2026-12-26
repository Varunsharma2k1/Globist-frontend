import React from 'react';
import { View, Text, ScrollView, Alert, StyleSheet, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BedDouble, ChevronRight, Send } from 'lucide-react-native';
import Header from '../../../components/Header';
import Skeleton from '../../../components/Skeleton';
import PressableScale from '../../../components/PressableScale';
import PhotoCarousel from '../../../components/PhotoCarousel';
import { useTheme } from '../../../hooks/useTheme';
import { useRequireAuth } from '../../../hooks/useRequireAuth';
import { prettyDay } from '../../../api/stays';
import { apiMessage } from '../../../api/agencyPortal';
import { HubError } from '../../regionHub/components/HubSkeleton';
import StayDatesField from '../components/StayDatesField';
import StayRoomOption from '../components/StayRoomOption';
import StayBookBar from '../components/StayBookBar';
import StayGuestTapes from '../components/StayGuestTapes';
import StayPolicyNote from '../components/StayPolicyNote';
import { showBookOutcome } from '../utils/bookOutcome';
import { useStay } from '../hooks/useStay';
import { SPACING, RADIUS, FONTS } from '../../../theme';
import { cap, inr } from '../utils/stayForm';
import { useListingShare } from '../../../hooks/useListingShare';
import ReelShareSheet from '../../reels/components/ReelShareSheet';
import ShareToast from '../../reels/components/ShareToast';

/**
 * A hostel / stay: photos, about, amenities, rules; pick dates, a room type
 * and how many beds/rooms, and book instantly if every night has space.
 * Params: { stayId }.
 */
export default function StayScreen({ navigation, route }) {
  const { stayId } = route.params || {};
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { requireAuth } = useRequireAuth(navigation);
  const s = useStay(stayId);
  const stay = s.stay;
  const share = useListingShare('stay', stay);

  const onBook = () => {
    if (!s.room || !requireAuth({ name: 'Stay', params: { stayId } })) return;
    const unit = s.room.kind === 'dorm' ? 'bed' : 'room';
    Alert.alert(
      'Confirm your stay',
      `${s.pick.units} ${unit}${s.pick.units > 1 ? 's' : ''} · ${s.room.name}\n${prettyDay(s.dates.checkIn)} → ${prettyDay(
        s.dates.checkOut
      )}\nTotal ${inr(s.price.total)}`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Book',
          onPress: () =>
            s.book().then(
              (outcome) =>
                showBookOutcome(outcome, {
                  navigation,
                  stayName: stay.name,
                  unit: `${unit}${s.pick.units > 1 ? 's are' : ' is'}`,
                }),
              (e) => Alert.alert('Couldn’t book', apiMessage(e))
            ),
        },
      ]
    );
  };

  if (s.error && !stay) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <Header title="Stay" onBack={navigation.goBack} />
        <HubError onRetry={s.reload} topInset={0} />
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Header
        title={stay?.name || ''}
        onBack={navigation.goBack}
        rightElement={
          stay?._id ? (
            <PressableScale
              onPress={share.open}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel="Share stay"
              style={styles.shareBtn}
            >
              <Send size={20} color={colors.ink} />
            </PressableScale>
          ) : null
        }
      />
      {!stay ? (
        <View style={styles.pad}>
          <Skeleton width="100%" height={220} />
          <Skeleton width="70%" height={24} style={styles.gap} />
          <Skeleton width="100%" height={90} style={styles.gap} />
        </View>
      ) : (
        <>
          <ScrollView contentContainerStyle={{ paddingBottom: 120 + insets.bottom }}>
            {stay.photos.length ? (
              // Slides on its own, loops, pauses when swiped; dots show where you are.
              <PhotoCarousel
                photos={stay.photos}
                width={width}
                height={PHOTO_H}
                label={`${stay.name} photo`}
              />
            ) : (
              <View style={[styles.photo, { width, backgroundColor: colors.surfaceMuted }]}>
                <BedDouble size={36} color={colors.textMuted} />
              </View>
            )}
            <View style={styles.pad}>
              <Text style={[styles.title, { color: colors.heading }]}>{stay.name}</Text>
              <Text style={[styles.meta, { color: colors.textMuted }]}>
                {`${cap(stay.kind)} · ${stay.location}`}
              </Text>
              {/* Who runs it: opens the host's page (all photos, tapes, reviews). */}
              <PressableScale
                onPress={() =>
                  navigation.navigate('AgencyProfile', {
                    agency: { _id: stay.host.id, name: stay.host.name },
                  })
                }
                scaleTo={0.98}
                style={[styles.hostRow, { backgroundColor: colors.surfaceMuted }]}
                accessibilityRole="button"
                accessibilityLabel={`Hosted by ${stay.host.name}. Open their page`}
              >
                <View style={[styles.hostBadge, { backgroundColor: colors.ink }]}>
                  <Text style={[styles.hostInitial, { color: colors.inkContrast }]}>
                    {(stay.host.name || '?').trim().charAt(0).toUpperCase()}
                  </Text>
                </View>
                <View style={styles.hostCopy}>
                  <Text style={[styles.hostLabel, { color: colors.textMuted }]}>Hosted by</Text>
                  <Text style={[styles.hostName, { color: colors.heading }]} numberOfLines={1}>
                    {stay.host.name}
                  </Text>
                </View>
                <Text style={[styles.hostLink, { color: colors.textMuted }]}>View page</Text>
                <ChevronRight size={18} color={colors.textMuted} />
              </PressableScale>
              {stay.description ? (
                <Text style={[styles.body, { color: colors.text }]}>{stay.description}</Text>
              ) : null}
              {stay.amenities.length ? (
                <View style={styles.chips}>
                  {stay.amenities.map((a) => (
                    <View key={a} style={[styles.chip, { backgroundColor: colors.surfaceMuted }]}>
                      <Text style={[styles.chipText, { color: colors.text }]}>{a}</Text>
                    </View>
                  ))}
                </View>
              ) : null}
              <Text style={[styles.meta, { color: colors.textMuted }]}>
                {`Check-in from ${stay.checkInTime} · Check-out by ${stay.checkOutTime}`}
              </Text>
              <StayGuestTapes stayId={stayId} navigation={navigation} inset={PAD} />

              <Text style={[styles.section, { color: colors.heading }]}>Your dates</Text>
              <StayDatesField
                stayId={stayId}
                checkIn={s.dates.checkIn}
                checkOut={s.dates.checkOut}
                nights={s.dates.nights}
                onChange={s.setDates}
              />

              <Text style={[styles.section, { color: colors.heading }]}>Pick a room</Text>
              {stay.rooms.length && stay.rooms.every((r) => r.left === 0) ? (
                <View style={[styles.soldOut, { backgroundColor: colors.errorBg }]}>
                  <Text style={[styles.soldOutTitle, { color: colors.error }]}>
                    Sold out for these dates
                  </Text>
                  <Text style={[styles.meta, { color: colors.text }]}>
                    Every bed and room is booked. Try other dates on the calendar.
                  </Text>
                </View>
              ) : null}
              {stay.rooms.map((r) => (
                <StayRoomOption
                  key={r.id}
                  room={r}
                  selected={s.pick.roomId === r.id}
                  units={s.pick.units}
                  onSelect={() => s.selectRoom(r.id)}
                  onUnits={s.setUnits}
                />
              ))}

              <StayPolicyNote cancellation={stay.cancellation} />
              {stay.houseRules ? (
                <>
                  <Text style={[styles.section, { color: colors.heading }]}>House rules</Text>
                  <Text style={[styles.body, { color: colors.text }]}>{stay.houseRules}</Text>
                </>
              ) : null}
              {stay.address ? (
                <Text style={[styles.meta, styles.gap, { color: colors.textMuted }]}>
                  {stay.address}
                </Text>
              ) : null}
            </View>
          </ScrollView>
          <StayBookBar
            room={s.room}
            units={s.pick.units}
            nights={s.dates.nights}
            checkIn={s.dates.checkIn}
            checkOut={s.dates.checkOut}
            gstPercent={stay.gstPercent}
            price={s.price}
            startingPrice={stay.startingPrice}
            loading={s.booking}
            onBook={onBook}
          />
        </>
      )}

      {/* "Send to": chats, group plan chats, people you follow, plus apps. */}
      <ReelShareSheet
        visible={share.visible}
        send={share.send}
        onClose={share.close}
        onSent={share.onSent}
        onApp={share.openApp}
      />
      <ShareToast toast={share.toast} />
    </View>
  );
}

const PAD = SPACING.md + 4;
const PHOTO_H = 260;

const styles = StyleSheet.create({
  shareBtn: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  hostRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm + 2,
    padding: SPACING.sm + 2,
    borderRadius: RADIUS.lg,
    marginTop: SPACING.md,
  },
  hostBadge: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hostInitial: { ...FONTS.heavy, fontSize: 17 },
  hostCopy: { flex: 1 },
  hostLabel: { ...FONTS.body, fontSize: 12, lineHeight: 16 },
  hostName: { ...FONTS.semibold, fontSize: 16, lineHeight: 21 },
  hostLink: { ...FONTS.semibold, fontSize: 13 },
  container: { flex: 1 },
  flex: { flex: 1 },
  pad: { padding: PAD },
  gap: { marginTop: SPACING.md },
  photo: { height: PHOTO_H, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  title: { ...FONTS.display, fontSize: 24, lineHeight: 30 },
  meta: { ...FONTS.body, fontSize: 13, lineHeight: 18, marginTop: 4 },
  body: { ...FONTS.body, fontSize: 15, lineHeight: 22, marginTop: SPACING.sm },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.xs, marginVertical: SPACING.sm },
  chip: { borderRadius: RADIUS.pill, paddingHorizontal: 12, paddingVertical: 6 },
  chipText: { ...FONTS.body, fontSize: 13 },
  soldOut: { borderRadius: RADIUS.md, padding: SPACING.md, marginBottom: SPACING.sm },
  soldOutTitle: { ...FONTS.heading, fontSize: 15 },
  section: { ...FONTS.heading, fontSize: 18, marginTop: SPACING.lg, marginBottom: SPACING.sm },
});
