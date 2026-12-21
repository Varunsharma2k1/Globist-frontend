import React, { useEffect, useRef, useState } from 'react';
import { View, Text, Pressable, ActivityIndicator, ScrollView, StyleSheet } from 'react-native';
import { Circle, CircleCheck, BadgeCheck } from 'lucide-react-native';
import LocationInput from '../../postReel/components/LocationInput';
import { getJoinableTrips } from '../../../api/communities';
import { formatDay } from '../../booking/utils/departures';
import { useTheme } from '../../../hooks/useTheme';
import { SPACING, RADIUS, FONTS } from '../../../theme';

export const EMPTY_JOIN = { tripId: null, tripName: '', date: null };
export const joinIsComplete = (j) => Boolean(j.tripId && j.date);

/**
 * The "Join my trip" part of a new post: which TripTape trip, which date,
 * People who want to come book that same
 * date, so the trip always goes through TripTape (communities.joinTrip.js).
 *
 *   1. Your upcoming booked trips, one tap to pick.
 *   2. Or search a place (live suggestions, as on Post Tape) and pick one of
 *      the TripTape trips going there, on one of its dates.
 *
 * value / onChange: { tripId, tripName, date: 'YYYY-MM-DD' }.
 */
export default function JoinTripFields({ slug, value, onChange }) {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const [booked, setBooked] = useState([]); // your upcoming booked trips
  const [place, setPlace] = useState(''); // what's typed in the place box
  // Trips for the picked place: null = nothing searched yet, 'loading', or a list.
  const [found, setFound] = useState(null);
  const request = useRef(null);

  useEffect(() => {
    getJoinableTrips(slug)
      .then((r) => setBooked(r.booked || []))
      .catch(() => {}); // offline: searching still works once back
    return () => request.current?.abort();
  }, [slug]);

  const search = async (label) => {
    request.current?.abort(); // a slower, older answer must not win
    const controller = new AbortController();
    request.current = controller;
    setFound('loading');
    try {
      const r = await getJoinableTrips(slug, label, { signal: controller.signal });
      setFound(r.trips || []);
    } catch {
      if (request.current === controller) setFound([]);
    }
  };

  const pick = (trip, date) => onChange({ ...value, tripId: trip._id, tripName: trip.name, date });

  const unpick = () => onChange({ ...value, tripId: null, tripName: '', date: null });

  // One trip as a card. Tap anywhere on it to pick it (with its first date),
  // tap again to unpick. A trip with several dates also shows them as chips
  // to choose another; a booked trip has one date, shown as plain text.
  const tripCard = (trip, { mine } = {}) => {
    const picked = value.tripId === trip._id;
    const Tick = picked ? CircleCheck : Circle;
    const several = trip.dates.length > 1;
    return (
      <Pressable
        key={`${mine ? 'mine' : 'found'}-${trip._id}`}
        style={[styles.card, picked && styles.cardPicked]}
        onPress={() => (picked ? unpick() : pick(trip, trip.dates[0].date))}
        accessibilityRole="radio"
        accessibilityState={{ checked: picked }}
        accessibilityLabel={`${trip.name}, ${formatDay(trip.dates[0].date)}`}
      >
        <View style={styles.cardHead}>
          <Text style={styles.tripName} numberOfLines={1}>
            {trip.name}
          </Text>
          {mine ? (
            <View style={styles.bookedTag}>
              <BadgeCheck size={12} color={colors.ink} />
              <Text style={styles.bookedText}>Booked</Text>
            </View>
          ) : null}
          <View style={styles.spacer} />
          <Tick size={20} color={picked ? colors.ink : colors.divider} />
        </View>
        <Text style={styles.tripSub} numberOfLines={1}>
          {[
            trip.place,
            trip.duration ? `${trip.duration} days` : '',
            several ? '' : formatDay(trip.dates[0].date, { year: false }),
          ]
            .filter(Boolean)
            .join(' · ')}
        </Text>
        {several ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.dates}
          >
            {trip.dates.map((d) => {
              const on = picked && value.date === d.date;
              return (
                <Pressable
                  key={d.date}
                  onPress={() => pick(trip, d.date)}
                  style={[styles.dateChip, on && styles.dateChipOn]}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: on }}
                  accessibilityLabel={`${trip.name}, ${formatDay(d.date)}`}
                >
                  <Text style={[styles.dateText, on && styles.dateTextOn]}>
                    {formatDay(d.date, { year: false })}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        ) : null}
      </Pressable>
    );
  };

  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>Which trip are you going on?</Text>
      <Text style={styles.help}>
        Tap the trip you&apos;re going on. Anyone who wants to come books the same date, so you
        travel together.
      </Text>

      {booked.length ? (
        <>
          <Text style={styles.small}>Your upcoming trips</Text>
          {booked.map((t) => tripCard(t, { mine: true }))}
          <Text style={styles.small}>Or find another trip</Text>
        </>
      ) : null}

      <LocationInput
        label={null} // the "Which trip…" heading above already asks
        placeholder="Type a place, e.g. Spiti or Manali"
        value={place}
        onChangeText={(text) => {
          setPlace(text);
          if (!text.trim()) setFound(null);
        }}
        onPick={(p) => search(p.label)}
      />

      {found === 'loading' ? <ActivityIndicator color={colors.textMuted} /> : null}
      {Array.isArray(found) && !found.length ? (
        <Text style={styles.note}>
          No TripTape trips with upcoming dates there yet. Try a nearby place.
        </Text>
      ) : null}
      {Array.isArray(found) ? found.map((t) => tripCard(t)) : null}
    </View>
  );
}

function getStyles(colors) {
  return StyleSheet.create({
    wrap: { gap: SPACING.sm, marginTop: SPACING.sm },
    label: { ...FONTS.semibold, fontSize: 14, lineHeight: 19, color: colors.text },
    help: { ...FONTS.body, fontSize: 13, lineHeight: 18, color: colors.textMuted },
    small: {
      ...FONTS.semibold,
      fontSize: 12,
      lineHeight: 16,
      color: colors.textMuted,
      marginTop: SPACING.xs,
    },
    card: {
      padding: SPACING.md,
      borderRadius: RADIUS.md,
      backgroundColor: colors.surfaceMuted,
      borderWidth: 1.5,
      borderColor: 'transparent',
      gap: 2,
    },
    cardPicked: { borderColor: colors.ink },
    cardHead: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
    spacer: { flex: 1 },
    tripName: { flexShrink: 1, ...FONTS.semibold, fontSize: 15, lineHeight: 20, color: colors.ink },
    tripSub: { ...FONTS.body, fontSize: 12, lineHeight: 16, color: colors.textMuted },
    bookedTag: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 3,
      paddingHorizontal: 6,
      borderRadius: RADIUS.pill,
      borderWidth: 1,
      borderColor: colors.ink,
    },
    bookedText: { ...FONTS.semibold, fontSize: 11, lineHeight: 15, color: colors.ink },
    dates: { gap: SPACING.xs, paddingTop: SPACING.sm },
    dateChip: {
      paddingHorizontal: SPACING.md,
      paddingVertical: 6,
      borderRadius: RADIUS.pill,
      borderWidth: 1,
      borderColor: colors.divider,
    },
    dateChipOn: { backgroundColor: colors.ink, borderColor: colors.ink },
    dateText: { ...FONTS.semibold, fontSize: 13, lineHeight: 18, color: colors.text },
    dateTextOn: { color: colors.inkContrast },
    note: {
      ...FONTS.body,
      fontSize: 13,
      lineHeight: 18,
      color: colors.textMuted,
      backgroundColor: colors.surfaceMuted,
      borderRadius: RADIUS.md,
      padding: SPACING.md,
    },
  });
}
