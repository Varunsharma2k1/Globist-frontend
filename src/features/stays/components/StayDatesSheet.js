import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  Pressable,
  ScrollView,
  ActivityIndicator,
  StyleSheet,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { X } from 'lucide-react-native';
import Button from '../../../components/Button';
import BottomSheet from '../../../components/BottomSheet';
import { useTheme } from '../../../hooks/useTheme';
import { prettyDay } from '../../../api/stays';
import { SPACING, RADIUS, FONTS } from '../../../theme';
import { useStayCalendar } from '../hooks/useStayCalendar';
import { monthsAhead, calendarWindow, nightsBetween, pickDay } from '../utils/stayDates';
import StayCalendarMonth from './StayCalendarMonth';

const WEEK = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const PAD = SPACING.lg;

/** Pick check-in then check-out on a calendar that shows sold-out nights. */
export default function StayDatesSheet({ visible, stayId, checkIn, checkOut, onClose, onApply }) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { nights, loading } = useStayCalendar(stayId, visible);
  const [draft, setDraft] = useState({ checkIn, checkOut });
  const [error, setError] = useState(null);
  const months = useMemo(() => monthsAhead(), []);
  const win = useMemo(() => calendarWindow(), []);
  const cell = Math.floor((Math.min(width, 520) - PAD * 2) / 7);

  // Each opening starts from the dates already chosen.
  useEffect(() => {
    if (visible) {
      setDraft({ checkIn, checkOut });
      setError(null);
    }
  }, [visible, checkIn, checkOut]);

  const onPick = (day) => {
    const next = pickDay(draft, day, (d) => Boolean(nights[d]?.soldOut));
    if (next.error) setError(next.error);
    else {
      setError(null);
      setDraft(next);
    }
  };

  const n = draft.checkIn && draft.checkOut ? nightsBetween(draft.checkIn, draft.checkOut) : 0;
  const hint = error
    ? error
    : !draft.checkOut
      ? 'Now pick your check-out day'
      : `${n} ${n === 1 ? 'night' : 'nights'}`;

  return (
    <BottomSheet visible={visible} onClose={onClose} maxHeight={0.88}>
      <View style={styles.header}>
            <Text style={[styles.heading, { color: colors.heading }]}>Your dates</Text>
            {loading ? <ActivityIndicator size="small" color={colors.textMuted} /> : null}
            <View style={styles.flex} />
            <Pressable onPress={onClose} hitSlop={12} accessibilityLabel="Close">
              <X size={20} color={colors.text} />
            </Pressable>
          </View>

          <View style={[styles.summary, { borderColor: colors.divider }]}>
            <Ends label="CHECK-IN" day={draft.checkIn} colors={colors} />
            <View style={[styles.sep, { backgroundColor: colors.divider }]} />
            <Ends label="CHECK-OUT" day={draft.checkOut} colors={colors} />
          </View>

          <View style={[styles.week, { paddingHorizontal: PAD }]}>
            {WEEK.map((d, i) => (
              <Text key={i} style={[styles.weekDay, { width: cell, color: colors.textMuted }]}>
                {d}
              </Text>
            ))}
          </View>
          <ScrollView contentContainerStyle={{ paddingHorizontal: PAD, paddingTop: SPACING.sm }}>
            {months.map((m) => (
              <StayCalendarMonth
                key={`${m.year}-${m.month}`}
                month={m}
                cell={cell}
                nights={nights}
                checkIn={draft.checkIn}
                checkOut={draft.checkOut}
                window={win}
                onPick={onPick}
              />
            ))}
          </ScrollView>

          <View
            style={[
              styles.footer,
              { borderTopColor: colors.divider, paddingBottom: SPACING.md + insets.bottom },
            ]}
          >
            <View style={styles.legend}>
              <Text style={[styles.legendText, styles.struck, { color: colors.textMuted }]}>
                12
              </Text>
              <Text style={[styles.legendText, { color: colors.textMuted }]}>Sold out</Text>
              <View style={[styles.fewDot, { backgroundColor: colors.accent }]} />
              <Text style={[styles.legendText, { color: colors.textMuted }]}>Few left</Text>
            </View>
            <Text
              style={[styles.hint, { color: error ? colors.error : colors.text }]}
              accessibilityLiveRegion="polite"
            >
              {hint}
            </Text>
            <Button
              title="Apply dates"
              // Button has no disabled state: dim it and ignore taps until check-out is picked.
              style={!draft.checkOut && styles.off}
              onPress={() =>
                draft.checkOut && onApply({ checkIn: draft.checkIn, checkOut: draft.checkOut })
              }
            />
          </View>
    </BottomSheet>
  );
}

function Ends({ label, day, colors }) {
  return (
    <View style={styles.flex}>
      <Text style={[styles.endLabel, { color: colors.textMuted }]}>{label}</Text>
      <Text style={[styles.endDay, { color: day ? colors.heading : colors.textMuted }]}>
        {day ? prettyDay(day) : 'Pick a day'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    paddingHorizontal: PAD,
  },
  flex: { flex: 1 },
  heading: { ...FONTS.heading, fontSize: 18 },
  summary: {
    flexDirection: 'row',
    marginHorizontal: PAD,
    marginTop: SPACING.md,
    padding: SPACING.md,
    borderWidth: 1,
    borderRadius: RADIUS.md,
  },
  sep: { width: 1, marginHorizontal: SPACING.md },
  endLabel: { ...FONTS.bold, fontSize: 11, letterSpacing: 0.8 },
  endDay: { ...FONTS.heading, fontSize: 15, marginTop: 2 },
  week: { flexDirection: 'row', marginTop: SPACING.md },
  weekDay: { ...FONTS.semibold, fontSize: 12, textAlign: 'center' },
  footer: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: PAD,
    paddingTop: SPACING.sm,
  },
  legend: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendText: { ...FONTS.body, fontSize: 12 },
  struck: { textDecorationLine: 'line-through' },
  fewDot: { width: 5, height: 5, borderRadius: 3, marginLeft: SPACING.sm },
  hint: { ...FONTS.semibold, fontSize: 14, marginVertical: SPACING.sm },
  off: { opacity: 0.4 },
});
