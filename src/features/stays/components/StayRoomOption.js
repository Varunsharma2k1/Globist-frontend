import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { Check } from 'lucide-react-native';
import { useTheme } from '../../../hooks/useTheme';
import { SPACING, RADIUS, FONTS } from '../../../theme';
import { inr } from '../utils/stayForm';
import UnitStepper from './UnitStepper';

const MAX_PER_BOOKING = 12;
const GENDER = { female: 'Female only', male: 'Male only', mixed: 'Mixed' };

/**
 * One room type for the chosen dates: price per bed/room per night, how
 * many are left, and (when picked) how many to book.
 */
export default function StayRoomOption({ room, selected, units, onSelect, onUnits }) {
  const { colors } = useTheme();
  const dorm = room.kind === 'dorm';
  const left = room.left;
  const full = left === 0;
  const max = Math.max(1, Math.min(MAX_PER_BOOKING, left ?? MAX_PER_BOOKING));
  const unit = dorm ? 'bed' : 'room';

  return (
    <Pressable
      onPress={full ? undefined : onSelect}
      disabled={full}
      style={[
        styles.card,
        { borderColor: selected ? colors.ink : colors.divider, opacity: full ? 0.6 : 1 },
        selected && { backgroundColor: colors.surfaceMuted },
      ]}
      accessibilityRole="radio"
      accessibilityState={{ checked: selected, disabled: full }}
      accessibilityLabel={`${room.name}, ${inr(room.pricePerNight)} per ${unit} per night${
        full ? ', sold out for these dates' : left != null ? `, ${left} left` : ''
      }`}
    >
      <View style={styles.top}>
        <View style={styles.flex}>
          <Text style={[styles.name, { color: colors.text }]}>{room.name}</Text>
          <Text style={[styles.meta, { color: colors.textMuted }]}>
            {dorm
              ? `Dorm bed · ${GENDER[room.gender] || 'Mixed'}`
              : `Private room · sleeps ${room.sleeps}`}
          </Text>
          {left != null && !full ? (
            <Text style={[styles.avail, { color: left <= 3 ? colors.accent : colors.success }]}>
              {`${left} ${unit}${left === 1 ? '' : 's'} left for your dates`}
            </Text>
          ) : null}
        </View>
        {selected ? <Check size={18} color={colors.ink} /> : null}
      </View>
      <View style={styles.bottom}>
        <Text style={[styles.price, { color: colors.text }]}>
          {inr(room.pricePerNight)}
          <Text style={[styles.meta, { color: colors.textMuted }]}>{` / ${unit} / night`}</Text>
        </Text>
        {full ? (
          <View style={[styles.soldOut, { backgroundColor: colors.errorBg }]}>
            <Text style={[styles.left, { color: colors.error }]}>Sold out</Text>
          </View>
        ) : selected ? (
          <UnitStepper value={units} min={1} max={max} label={`${unit}s`} onChange={onUnits} />
        ) : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1.5,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    marginBottom: SPACING.sm,
  },
  top: { flexDirection: 'row', alignItems: 'flex-start' },
  flex: { flex: 1 },
  name: { ...FONTS.semibold, fontSize: 15 },
  meta: { ...FONTS.body, fontSize: 12, marginTop: 2 },
  bottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: SPACING.sm,
  },
  price: { ...FONTS.semibold, fontSize: 16 },
  left: { ...FONTS.semibold, fontSize: 13 },
  avail: { ...FONTS.semibold, fontSize: 12, marginTop: 4 },
  soldOut: { borderRadius: RADIUS.pill, paddingHorizontal: 10, paddingVertical: 4 },
});
