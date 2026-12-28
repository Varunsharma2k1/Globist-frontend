import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { ChevronRight, CalendarDays } from 'lucide-react-native';
import { useTheme } from '../../../hooks/useTheme';
import SoonCard from '../../regionHub/components/SoonCard';
import { formatDay, todayIso } from '../../booking/utils/departures';
import { SPACING, RADIUS, FONTS } from '../../../theme';

const SHOWN = 4;
const day = (d) => String(d).slice(0, 10); // server: the agency's picked day at UTC midnight

/**
 * The agency's upcoming batches: "Fri, 4 Dec – Thu, 10 Dec · Filling fast".
 * Tapping an open one goes to booking with that date picked. Renders
 * nothing for trips without batches (their dates are picked in booking);
 * "coming soon" when every batch has already left.
 */
export default function TripDepartures({ departures, onPick }) {
  const { colors, typography } = useTheme();
  const styles = getStyles(colors);
  const [all, setAll] = useState(false);
  const today = todayIso();
  const upcoming = (departures || []).filter((b) => day(b.start) > today);
  if (!departures?.length) return null;
  if (!upcoming.length) {
    return (
      <View style={styles.section}>
        <Text style={typography.h3}>Departure dates</Text>
        <View style={styles.soon}>
          <SoonCard icon={CalendarDays} text="New departure dates will be live here soon." />
        </View>
      </View>
    );
  }
  const shown = all ? upcoming : upcoming.slice(0, SHOWN);

  return (
    <View style={styles.section}>
      <Text style={typography.h3}>Departure dates</Text>
      <View style={styles.list}>
        {shown.map((b) => {
          const soldOut = b.status === 'sold_out' || b.seatsLeft === 0;
          const status = soldOut
            ? { text: 'Sold out', color: colors.textMuted }
            : b.status === 'filling_fast'
              ? { text: 'Filling fast', color: colors.error }
              : { text: 'Seats available', color: colors.success };
          const seats = !soldOut && b.seatsLeft ? ` · ${b.seatsLeft} left` : '';
          return (
            <TouchableOpacity
              key={day(b.start)}
              style={[styles.row, soldOut && styles.rowOff]}
              onPress={() => onPick(day(b.start))}
              disabled={soldOut}
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityLabel={`Book ${formatDay(day(b.start))}, ${status.text}`}
            >
              <View style={styles.rowText}>
                <Text style={[styles.dates, soldOut && styles.datesOff]}>
                  {formatDay(day(b.start), { year: false })} –{' '}
                  {formatDay(day(b.end), { year: false })}
                </Text>
                <Text style={[styles.status, { color: status.color }]}>
                  {status.text}
                  {seats}
                </Text>
              </View>
              {soldOut ? null : <ChevronRight size={18} color={colors.textMuted} />}
            </TouchableOpacity>
          );
        })}
      </View>
      {upcoming.length > SHOWN ? (
        <TouchableOpacity onPress={() => setAll(!all)} activeOpacity={0.6}>
          <Text style={styles.more}>
            {all ? 'Show fewer' : `Show all ${upcoming.length} dates`}
          </Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

function getStyles(colors) {
  return StyleSheet.create({
    section: { marginBottom: SPACING.lg },
    soon: { marginTop: SPACING.sm },
    list: { marginTop: SPACING.sm, gap: SPACING.sm },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: SPACING.sm,
      padding: SPACING.md,
      borderRadius: RADIUS.md,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: colors.divider,
    },
    rowOff: { backgroundColor: colors.surfaceMuted },
    rowText: { flex: 1 },
    dates: { ...FONTS.semibold, fontSize: 14, lineHeight: 19, color: colors.ink },
    datesOff: { color: colors.textMuted, textDecorationLine: 'line-through' },
    status: { ...FONTS.body, fontSize: 12, lineHeight: 16, marginTop: 2 },
    more: {
      ...FONTS.semibold,
      fontSize: 14,
      lineHeight: 19,
      color: colors.ink,
      textDecorationLine: 'underline',
      marginTop: SPACING.sm,
    },
  });
}
