import React from 'react';
import { View, Text, ScrollView, StyleSheet } from 'react-native';
import PressableScale from '../../../components/PressableScale';
import { useTheme } from '../../../hooks/useTheme';
import { FONTS } from '../../../theme';

/**
 * Place chips ("Manali 4"): tapping one shows that place's trips.
 * `scroll`: one sideways-scrolling row (Home); otherwise the chips wrap onto
 * new lines (the search screen). `inset`: side padding of the scrolling row.
 */
export default function DestinationChips({
  destinations,
  onPick,
  scroll = false,
  inset = 0,
  style,
}) {
  if (!destinations?.length) return null;

  const chips = destinations.map((destination) => (
    <DestinationChip key={destination.name} destination={destination} onPick={onPick} />
  ));

  if (scroll) {
    return (
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={style}
        contentContainerStyle={[styles.row, { paddingHorizontal: inset }]}
      >
        {chips}
      </ScrollView>
    );
  }
  return <View style={[styles.row, styles.wrap, style]}>{chips}</View>;
}

function DestinationChip({ destination, onPick }) {
  const { colors } = useTheme();
  const { name, count } = destination;
  return (
    <PressableScale
      onPress={() => onPick(name)}
      scaleTo={0.96}
      style={[
        styles.chip,
        { backgroundColor: colors.home.chipBg, borderColor: colors.home.chipBorder },
      ]}
      accessibilityRole="button"
      accessibilityLabel={`${name}, ${count} ${count === 1 ? 'trip' : 'trips'}`}
    >
      <Text style={[styles.name, { color: colors.ink }]}>{name}</Text>
      <Text style={[styles.count, { color: colors.textMuted }]}>{count}</Text>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 8 },
  wrap: { flexWrap: 'wrap' },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 38,
    paddingHorizontal: 14,
    borderRadius: 999,
    borderWidth: 1,
  },
  name: { ...FONTS.semibold, fontSize: 14, lineHeight: 19 },
  count: { ...FONTS.body, fontSize: 13, lineHeight: 18 },
});
