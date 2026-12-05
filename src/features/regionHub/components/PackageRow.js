import React, { memo, useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Image } from 'expo-image';
import { Star, Flame, Users, Clock3, Mountain } from 'lucide-react-native';
import PressableScale from '../../../components/PressableScale';
import VerifiedBadge from '../../../components/VerifiedBadge';
import { useTheme } from '../../../hooks/useTheme';
import { FONTS, SPACING, RADIUS, COLORS } from '../../../theme';
import { rupees, shortDate } from '../utils/hubStyle';
import { getCoverImage } from '../../../data/coverImages';

const SIGNAL_ICON = { seats: Clock3, filling: Flame, booked: Users };

/** A demand line ("Only 3 seats left") in a calm, warm pill. */
function SignalPill({ signal, colors }) {
  if (!signal) return null;
  const Icon = SIGNAL_ICON[signal.kind] || Flame;
  const urgent = signal.kind !== 'booked';
  const fg = urgent ? COLORS.error : colors.accent;
  return (
    <View style={[styles.signal, { backgroundColor: urgent ? COLORS.errorBg : colors.accentSoft }]}>
      <Icon size={11} color={fg} strokeWidth={2.4} />
      <Text style={[styles.signalText, { color: fg }]}>{signal.label}</Text>
    </View>
  );
}

/** Trip row for the hub's "Trending packages" and the matched-trips list. */
function PackageRow({ trip, onPress, right }) {
  const { colors } = useTheme();
  const agency = trip.agency || {};
  const dep = trip.nextDeparture;
  // Agency's own photo first, then a landscape photo for its type (same as Explore).
  const cover = getCoverImage(trip);
  const [failed, setFailed] = useState(false);
  return (
    <PressableScale
      onPress={() => onPress?.(trip)}
      style={styles.row}
      scaleTo={0.985}
      accessibilityRole="button"
      accessibilityLabel={`${trip.title}, ${rupees(trip.price)} per person`}
    >
      <View style={[styles.thumb, { backgroundColor: colors.surfaceMuted }]}>
        <Mountain size={30} color={colors.textMuted} strokeWidth={1.4} />
        {cover && !failed ? (
          <Image
            source={cover}
            style={StyleSheet.absoluteFill}
            contentFit="cover"
            transition={200}
            cachePolicy="memory-disk"
            recyclingKey={String(trip._id)}
            onError={() => setFailed(true)}
          />
        ) : null}
      </View>
      <View style={styles.copy}>
        <Text style={[styles.title, { color: colors.text }]} numberOfLines={2}>
          {trip.title}
        </Text>
        <View style={styles.agencyRow}>
          <Text style={[styles.agency, { color: colors.textMuted }]} numberOfLines={1}>
            {agency.name}
          </Text>
          {agency.isVerified ? <VerifiedBadge size={12} /> : null}
          {agency.rating ? (
            <>
              <Star size={11} color={colors.accent} fill={colors.accent} style={styles.star} />
              <Text style={[styles.agency, { color: colors.textMuted }]}>
                {agency.rating.toFixed(1)}
              </Text>
            </>
          ) : null}
        </View>
        <Text style={[styles.meta, { color: colors.textMuted }]} numberOfLines={1}>
          {[trip.duration, dep?.start ? `Next ${shortDate(dep.start)}` : null]
            .filter(Boolean)
            .join('  ·  ')}
        </Text>
        <View style={styles.bottom}>
          <Text style={[styles.price, { color: colors.ink }]}>
            {rupees(trip.price)}
            <Text style={[styles.per, { color: colors.textMuted }]}> /person</Text>
          </Text>
          <SignalPill signal={trip.signal} colors={colors} />
        </View>
      </View>
      {right}
    </PressableScale>
  );
}

export default memo(PackageRow);

const styles = StyleSheet.create({
  row: { flexDirection: 'row', paddingVertical: SPACING.sm + 2 },
  thumb: {
    width: 88,
    height: 104,
    borderRadius: RADIUS.md - 4,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  copy: { flex: 1, marginLeft: SPACING.md - 2, justifyContent: 'center' },
  title: { ...FONTS.semibold, fontSize: 15, lineHeight: 20 },
  agencyRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 3 },
  agency: { ...FONTS.body, fontSize: 12.5, flexShrink: 1 },
  star: { marginLeft: 4 },
  meta: { ...FONTS.body, fontSize: 12.5, marginTop: 2 },
  bottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 6,
    gap: 6,
  },
  price: { ...FONTS.heading, fontSize: 15 },
  per: { ...FONTS.body, fontSize: 12 },
  signal: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: RADIUS.pill,
    flexShrink: 1,
  },
  signalText: { ...FONTS.semibold, fontSize: 11 },
});
