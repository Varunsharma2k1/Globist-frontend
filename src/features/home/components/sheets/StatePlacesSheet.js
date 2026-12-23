import React from 'react';
import { View, Text, ScrollView, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MapPin, ChevronRight, BedDouble, ShieldCheck } from 'lucide-react-native';
import PressableScale from '../../../../components/PressableScale';
import BottomSheet from '../../../../components/BottomSheet';
import { useTheme } from '../../../../hooks/useTheme';
import { FONTS, SPACING } from '../../../../theme';

/**
 * A state's places ("Himachal Pradesh" → Old Manali, Kasol…), opened from
 * Home's state cards, for trips or stays.
 * `state`: { name, count, places, unit: 'trip' | 'stay' } or null.
 * `onPick(query)`: the place, or the state itself for "All trips/stays in …".
 */
export default function StatePlacesSheet({ state, onClose, onPick }) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  // Keep the last state while the sheet glides shut, so it doesn't go blank.
  const last = React.useRef(state);
  if (state) last.current = state;
  const s = last.current;
  const unit = s?.unit || 'stay';
  const many = (n) => `${n} ${unit}${n === 1 ? '' : 's'}`;

  const Row = ({ icon: Icon, label, count, query, strong }) => (
    <PressableScale
      onPress={() => onPick(query)}
      scaleTo={0.98}
      style={[styles.row, { borderBottomColor: colors.divider }]}
      accessibilityRole="button"
      accessibilityLabel={`${label}, ${many(count)}`}
    >
      <Icon size={18} color={strong ? colors.accent : colors.textMuted} />
      <Text
        style={[styles.label, { color: colors.ink }, strong && FONTS.semibold]}
        numberOfLines={1}
      >
        {label}
      </Text>
      <Text style={[styles.count, { color: colors.textMuted }]}>{count}</Text>
      <ChevronRight size={18} color={colors.textMuted} />
    </PressableScale>
  );

  return (
    <BottomSheet
      visible={Boolean(state)}
      onClose={onClose}
      maxHeight={0.75}
      style={{ backgroundColor: colors.surface }}
    >
      {s ? (
        <View style={[styles.sheet, { paddingBottom: insets.bottom + SPACING.md }]}>
          <Text style={[styles.title, { color: colors.heading }]}>{s.name}</Text>
          <Text style={[styles.sub, { color: colors.textMuted }]}>
            {many(s.count)} · pick a place
          </Text>
          <ScrollView showsVerticalScrollIndicator={false}>
            <Row
              icon={unit === 'trip' ? ShieldCheck : BedDouble}
              label={`All ${unit}s in ${s.name}`}
              count={s.count}
              query={s.name}
              strong
            />
            {s.places.map((p) => (
              <Row key={p.name} icon={MapPin} label={p.name} count={p.count} query={p.name} />
            ))}
          </ScrollView>
        </View>
      ) : null}
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  sheet: { paddingHorizontal: SPACING.lg, paddingTop: SPACING.sm, flexShrink: 1 },
  title: { ...FONTS.heading, fontSize: 20, lineHeight: 26 },
  sub: { ...FONTS.body, fontSize: 14, lineHeight: 20, marginTop: 2, marginBottom: SPACING.sm },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  label: { ...FONTS.body, fontSize: 15, lineHeight: 20, flex: 1 },
  count: { ...FONTS.body, fontSize: 13 },
});
