import React, { useState } from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { CalendarDays } from 'lucide-react-native';
import { useTheme } from '../../../hooks/useTheme';
import { prettyDay } from '../../../api/stays';
import { SPACING, RADIUS, FONTS } from '../../../theme';
import StayDatesSheet from './StayDatesSheet';

/** The chosen check-in → check-out; tap to change them on the calendar. */
export default function StayDatesField({ stayId, checkIn, checkOut, nights, onChange }) {
  const { colors } = useTheme();
  const [open, setOpen] = useState(false);
  return (
    <>
      <Pressable
        onPress={() => setOpen(true)}
        style={[
          styles.field,
          { borderColor: colors.divider, backgroundColor: colors.surfaceMuted },
        ]}
        accessibilityRole="button"
        accessibilityLabel={`Dates: ${prettyDay(checkIn)} to ${prettyDay(checkOut)}, ${nights} nights. Change dates`}
      >
        <CalendarDays size={20} color={colors.ink} />
        <View style={styles.flex}>
          <Text style={[styles.label, { color: colors.textMuted }]}>CHECK-IN</Text>
          <Text style={[styles.day, { color: colors.heading }]}>{prettyDay(checkIn)}</Text>
        </View>
        <View style={styles.flex}>
          <Text style={[styles.label, { color: colors.textMuted }]}>CHECK-OUT</Text>
          <Text style={[styles.day, { color: colors.heading }]}>{prettyDay(checkOut)}</Text>
        </View>
        <View style={[styles.nights, { backgroundColor: colors.background }]}>
          <Text style={[styles.nightsText, { color: colors.text }]}>
            {`${nights} ${nights === 1 ? 'night' : 'nights'}`}
          </Text>
        </View>
      </Pressable>
      <StayDatesSheet
        visible={open}
        stayId={stayId}
        checkIn={checkIn}
        checkOut={checkOut}
        onClose={() => setOpen(false)}
        onApply={(d) => {
          setOpen(false);
          onChange(d);
        }}
      />
    </>
  );
}

const styles = StyleSheet.create({
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    padding: SPACING.md,
    borderRadius: RADIUS.md,
    borderWidth: 1,
  },
  flex: { flex: 1 },
  label: { ...FONTS.bold, fontSize: 11, letterSpacing: 0.8 },
  day: { ...FONTS.heading, fontSize: 15, marginTop: 2 },
  nights: { borderRadius: RADIUS.pill, paddingHorizontal: 10, paddingVertical: 5 },
  nightsText: { ...FONTS.semibold, fontSize: 12 },
});
