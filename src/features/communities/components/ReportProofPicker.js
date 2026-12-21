import React, { useEffect, useState } from 'react';
import { View, Text, Pressable, ActivityIndicator, StyleSheet } from 'react-native';
import { BadgeCheck, Clapperboard, Circle, CircleCheck } from 'lucide-react-native';
import { getReportProofs } from '../../../api/communities';
import { useTheme } from '../../../hooks/useTheme';
import { SPACING, RADIUS, FONTS } from '../../../theme';
import { tripDates } from '../utils/format';

/**
 * For a trip report: pick the trip it is about, which also proves it
 * happened. The server lists, latest first and each only once
 * (communities.trust.js):
 *   - a completed trip you booked on TripTape in this community's region
 *     (its name, place and travel dates)
 *   - a tape you posted from the region
 *
 * Only the latest FIRST_FEW load at first; "View all" fetches the rest.
 *
 * value / onChange: { booking: id, label } or { reel: id, label }, or null
 * (nothing picked). label = the trip's name or the tape's place.
 */
const FIRST_FEW = 4;

export default function ReportProofPicker({ slug, value, onChange }) {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  // 'loading' | 'failed' | { bookings, tapes, hasMore }
  const [state, setState] = useState('loading');
  const [loadingAll, setLoadingAll] = useState(false);

  useEffect(() => {
    let live = true;
    getReportProofs(slug, { limit: FIRST_FEW })
      .then((proofs) => live && setState(proofs))
      .catch(() => live && setState('failed'));
    return () => {
      live = false;
    };
  }, [slug]);

  // "View all": the whole list replaces the first few (same order, so
  // whatever is picked stays picked).
  const viewAll = async () => {
    setLoadingAll(true);
    try {
      setState(await getReportProofs(slug));
    } catch {
      // Keep the first few; the button stays to try again.
    } finally {
      setLoadingAll(false);
    }
  };

  if (state === 'loading') {
    return <ActivityIndicator style={{ marginVertical: SPACING.md }} color={colors.textMuted} />;
  }
  if (state === 'failed') {
    return <Text style={styles.note}>Could not load your trips. Check your connection.</Text>;
  }
  if (!state.bookings.length && !state.tapes.length) {
    return (
      <Text style={styles.note}>
        Trip reports need proof: a completed trip booked on TripTape, or a tape you posted from this
        region. Post a tape of your trip, then come back.
      </Text>
    );
  }

  const isPicked = (kind, id) => value?.[kind] === id;
  // A plain function (not a component made inside render), so rows aren't rebuilt each time.
  const row = ({ kind, id, icon: Icon, title, sub, latest }) => {
    const picked = isPicked(kind, id);
    const Tick = picked ? CircleCheck : Circle;
    return (
      <Pressable
        key={id}
        style={[styles.row, picked && { borderColor: colors.ink }]}
        onPress={() => onChange(picked ? null : { [kind]: id, label: title })}
        accessibilityRole="radio"
        accessibilityState={{ checked: picked }}
      >
        <Icon size={18} color={colors.textMuted} />
        <View style={styles.rowMain}>
          <View style={styles.titleRow}>
            <Text style={styles.rowTitle} numberOfLines={1}>
              {title}
            </Text>
            {latest ? <Text style={styles.latest}>Latest</Text> : null}
          </View>
          <Text style={styles.rowSub} numberOfLines={2}>
            {sub}
          </Text>
        </View>
        <Tick size={20} color={picked ? colors.ink : colors.divider} />
      </Pressable>
    );
  };

  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>Which trip?</Text>
      {state.bookings.map((b, i) =>
        row({
          kind: 'booking',
          id: b._id,
          icon: BadgeCheck,
          title: b.title,
          // e.g. "Kaza, Chandratal · 27 Nov – 3 Dec · Booked on TripTape"
          sub: [b.place, tripDates(b.checkIn, b.checkOut, { utc: false }), 'Booked on TripTape']
            .filter(Boolean)
            .join(' · '),
          latest: i === 0,
        })
      )}
      {state.tapes.map((t, i) =>
        row({
          kind: 'reel',
          id: t._id,
          icon: Clapperboard,
          title: t.location,
          sub: [
            'Your tape',
            t.postedAt ? `posted ${tripDates(t.postedAt, t.postedAt, { utc: false })}` : '',
            'readers can watch it',
          ]
            .filter(Boolean)
            .join(' · '),
          latest: !state.bookings.length && i === 0,
        })
      )}
      {state.hasMore ? (
        <Pressable
          style={styles.viewAll}
          onPress={viewAll}
          disabled={loadingAll}
          accessibilityRole="button"
        >
          {loadingAll ? (
            <ActivityIndicator color={colors.ink} />
          ) : (
            <Text style={styles.viewAllText}>View all trips</Text>
          )}
        </Pressable>
      ) : null}
    </View>
  );
}

function getStyles(colors) {
  return StyleSheet.create({
    wrap: { gap: SPACING.sm, marginTop: SPACING.sm },
    label: { ...FONTS.semibold, fontSize: 14, lineHeight: 19, color: colors.text },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: SPACING.md,
      padding: SPACING.md,
      borderRadius: RADIUS.md,
      borderWidth: 1.5,
      borderColor: 'transparent',
      backgroundColor: colors.surfaceMuted,
    },
    rowMain: { flex: 1 },
    viewAll: {
      alignSelf: 'center',
      minHeight: 36,
      justifyContent: 'center',
      paddingHorizontal: SPACING.lg,
      borderRadius: RADIUS.pill,
      borderWidth: 1,
      borderColor: colors.ink,
    },
    viewAllText: { ...FONTS.semibold, fontSize: 14, lineHeight: 19, color: colors.ink },
    titleRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
    latest: {
      ...FONTS.semibold,
      fontSize: 11,
      lineHeight: 15,
      color: colors.inkContrast,
      backgroundColor: colors.ink,
      borderRadius: RADIUS.pill,
      paddingHorizontal: 8,
      paddingVertical: 1,
      overflow: 'hidden',
    },
    rowTitle: {
      flexShrink: 1,
      ...FONTS.semibold,
      fontSize: 14,
      lineHeight: 19,
      color: colors.text,
    },
    rowSub: { ...FONTS.body, fontSize: 12, lineHeight: 16, color: colors.textMuted },
    note: {
      ...FONTS.body,
      fontSize: 13,
      lineHeight: 18,
      color: colors.textMuted,
      backgroundColor: colors.surfaceMuted,
      borderRadius: RADIUS.md,
      padding: SPACING.md,
      marginTop: SPACING.sm,
    },
  });
}
