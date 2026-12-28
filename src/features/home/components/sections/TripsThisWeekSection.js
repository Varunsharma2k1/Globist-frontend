import React, { useMemo } from 'react';
import { View, Text, ScrollView, StyleSheet } from 'react-native';
import { Image } from 'expo-image';
import PressableScale from '../../../../components/PressableScale';
import VerifiedBadge from '../../../../components/VerifiedBadge';
import { useTheme } from '../../../../hooks/useTheme';
import { getCoverImage } from '../../../../data/coverImages';
import { useTripCatalog } from '../../../tripSearch/hooks/useTripCatalog';
import { searchTrips } from '../../../tripSearch/utils/tripSearch';
import SectionTitle from './SectionTitle';
import { useAutoLoop } from './useAutoLoop';
import { PAD, GAP, T, TITLE_SCALE } from './layout';

const MAX = 8;
const WEEK_MS = 7 * 24 * 60 * 60 * 1000;
const CARD_W = 208;
const STEP = CARD_W + GAP; // one card + the gap: the carousel's snap

/**
 * Trips leaving in the next 7 days, soonest first. Fewer than 2 this week →
 * the soonest upcoming ones, titled "Upcoming trips" so the heading is never
 * false; none upcoming → hidden. Uses the trip catalogue already on the
 * phone, so it never waits for /home.
 */
export function pickTrips(trips, now = new Date()) {
  const upcoming = searchTrips(trips, ''); // bookable only, soonest departure first
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const week = upcoming.filter((t) => t.nextDeparture.start.getTime() - today < WEEK_MS);
  if (week.length >= 2) return { title: 'Trips this week', list: week.slice(0, MAX) };
  return { title: 'Upcoming trips', list: upcoming.slice(0, MAX) };
}

const days = (d) => {
  const n = parseInt(d, 10);
  return Number.isFinite(n) && n > 0 ? `${n} ${n === 1 ? 'day' : 'days'}` : null;
};
const price = (p) =>
  Number.isFinite(p) && p > 0 ? `₹${Math.round(p).toLocaleString('en-IN')} per person` : null;

export default function TripsThisWeekSection({ onOpen }) {
  const { trips } = useTripCatalog();
  const { title, list } = useMemo(() => pickTrips(trips), [trips]);
  const { copies, scrollProps } = useAutoLoop(list.length, STEP);
  if (!list.length) return null;
  return (
    <View>
      <SectionTitle title={title} />
      <ScrollView
        {...scrollProps}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.row}
        decelerationRate="fast"
        snapToInterval={STEP}
        snapToAlignment="start"
      >
        {copies.map((copy) =>
          list.map((trip) => (
            <TripCard
              key={`${trip._id}-${copy}`}
              trip={trip}
              hidden={copy === 1} // the loop's copy: screen readers skip it
              onPress={() => onOpen(trip)}
            />
          ))
        )}
      </ScrollView>
    </View>
  );
}

function TripCard({ trip, hidden, onPress }) {
  const { colors } = useTheme();
  const meta = [days(trip.duration), price(trip.price)].filter(Boolean).join(' · ');
  const agency = trip.agency?.name;
  const cover = getCoverImage(trip);
  return (
    <PressableScale
      onPress={onPress}
      scaleTo={0.97}
      style={styles.card}
      accessibilityRole="button"
      accessibilityLabel={[trip.title, meta, agency].filter(Boolean).join(', ')}
      accessibilityElementsHidden={hidden}
      importantForAccessibility={hidden ? 'no-hide-descendants' : 'auto'}
    >
      <View style={[styles.photo, { backgroundColor: colors.surfaceMuted }]}>
        {cover ? (
          <Image
            source={{ uri: cover }}
            style={StyleSheet.absoluteFill}
            contentFit="cover"
            cachePolicy="memory-disk"
            transition={150}
          />
        ) : null}
      </View>
      {trip.title ? (
        <Text
          style={[styles.name, { color: colors.heading }]}
          numberOfLines={1}
          maxFontSizeMultiplier={TITLE_SCALE}
        >
          {trip.title}
        </Text>
      ) : null}
      {meta ? (
        <Text style={[T.meta, styles.line, { color: colors.textMuted }]} numberOfLines={1}>
          {meta}
        </Text>
      ) : null}
      {agency ? (
        <View style={[styles.agency, styles.line]}>
          <Text style={[T.meta, styles.agencyName, { color: colors.textMuted }]} numberOfLines={1}>
            {agency}
          </Text>
          {trip.agency.isVerified ? <VerifiedBadge size={13} /> : null}
        </View>
      ) : null}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  row: { paddingHorizontal: PAD, gap: GAP },
  card: { width: CARD_W },
  photo: { height: 144, borderRadius: 20, overflow: 'hidden' },
  name: { ...T.eventTitle, marginTop: 10 },
  line: { marginTop: 2 },
  agency: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  agencyName: { flexShrink: 1 },
});
