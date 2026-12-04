import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import StarInput from './StarInput';
import RatingItem from './RatingItem';
import { getAgencyRatings } from '../../../api/reviews';
import { useTheme } from '../../../hooks/useTheme';
import { SPACING, RADIUS, FONTS } from '../../../theme';

const isServerId = (id) => /^[a-f0-9]{24}$/.test(String(id || ''));

/**
 * Top of an agency's Reviews tab: average stars, a 5→1 breakdown and the
 * newest ratings with the agency's replies. Every rating comes from a
 * traveller who finished a trip; the agency's own account can reply.
 */
export default function AgencyRatings({ agencyId, agencyName, isOwner = false, onOpenUser }) {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const [data, setData] = useState(null);

  useEffect(() => {
    if (!isServerId(agencyId)) return undefined;
    let alive = true;
    getAgencyRatings(agencyId)
      .then((d) => alive && setData(d))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [agencyId]);

  if (!data) return null;
  if (!data.count) {
    return (
      <View style={styles.card}>
        <Text style={styles.title}>No ratings yet</Text>
        <Text style={styles.muted}>Travellers rate their trip here after it ends.</Text>
      </View>
    );
  }

  const max = Math.max(...Object.values(data.breakdown), 1);
  return (
    <View style={styles.wrap}>
      <View style={styles.card}>
        <View style={styles.summary}>
          <View style={styles.big}>
            <Text style={styles.avg}>{data.average.toFixed(1)}</Text>
            <StarInput value={Math.round(data.average)} size={14} gap={2} />
            <Text style={styles.muted}>
              {data.count} rating{data.count > 1 ? 's' : ''}
            </Text>
          </View>
          <View style={styles.bars}>
            {[5, 4, 3, 2, 1].map((n) => (
              <View key={n} style={styles.barRow}>
                <Text style={styles.barLabel}>{n}</Text>
                <View style={styles.track}>
                  <View style={[styles.fill, { width: `${(data.breakdown[n] / max) * 100}%` }]} />
                </View>
              </View>
            ))}
          </View>
        </View>
      </View>

      {data.ratings.map((r) => (
        <RatingItem
          key={r._id}
          rating={r}
          agencyName={agencyName}
          isOwner={isOwner}
          onOpenUser={onOpenUser}
        />
      ))}
    </View>
  );
}

function getStyles(colors) {
  return StyleSheet.create({
    wrap: { marginBottom: SPACING.lg },
    card: {
      backgroundColor: colors.surfaceMuted,
      borderRadius: RADIUS.lg,
      padding: SPACING.md,
      marginBottom: SPACING.md,
    },
    title: { ...FONTS.heading, fontSize: 16, color: colors.text },
    muted: { ...FONTS.body, fontSize: 12, color: colors.textMuted },
    summary: { flexDirection: 'row', alignItems: 'center', gap: SPACING.lg },
    big: { alignItems: 'center', gap: 4 },
    avg: { ...FONTS.display, fontSize: 40, color: colors.text, lineHeight: 44 },
    bars: { flex: 1, gap: 4 },
    barRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
    barLabel: { ...FONTS.body, fontSize: 12, color: colors.textMuted, width: 10 },
    track: {
      flex: 1,
      height: 6,
      borderRadius: 3,
      backgroundColor: colors.divider,
      overflow: 'hidden',
    },
    fill: { height: 6, borderRadius: 3, backgroundColor: colors.accent },
  });
}
