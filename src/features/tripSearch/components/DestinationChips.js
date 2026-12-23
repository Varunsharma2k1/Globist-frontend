import React, { useState } from 'react';
import { View, Text, ScrollView, StyleSheet } from 'react-native';
import PressableScale from '../../../components/PressableScale';
import { useTheme } from '../../../hooks/useTheme';
import { FONTS } from '../../../theme';

/**
 * Place chips ("Manali 4"): tapping one shows that place's trips.
 * `scroll`: one sideways-scrolling row (Home); otherwise the chips wrap onto
 * new lines (the search screen). `inset`: side padding of the scrolling row.
 * `perView`: with `scroll`, show exactly this many equal chips inside the
 * inset (same width as the search bar above it); the rest scroll within that
 * box and it snaps chip by chip, so no half chip rests at the edge.
 */
const GAP = 8;
export default function DestinationChips({
  destinations,
  onPick,
  scroll = false,
  inset = 0,
  perView,
  unit = 'trip', // for screen readers: "Manali, 4 trips"
  style,
}) {
  const [boxW, setBoxW] = useState(0);
  if (!destinations?.length) return null;

  // Equal chips that fill the box exactly, perView at a time.
  const chipW = perView && boxW ? (boxW - GAP * (perView - 1)) / perView : undefined;
  const chips = destinations.map((destination) => (
    <DestinationChip
      key={destination.name}
      destination={destination}
      onPick={onPick}
      width={chipW}
      unit={unit}
    />
  ));

  if (scroll && perView) {
    return (
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={[{ marginHorizontal: inset }, style]}
        contentContainerStyle={styles.row}
        onLayout={(e) => setBoxW(e.nativeEvent.layout.width)}
        snapToInterval={chipW ? chipW + GAP : undefined}
        snapToAlignment="start"
        decelerationRate="fast"
      >
        {/* Hidden until measured, so chips don't jump from natural to equal widths. */}
        {chipW ? chips : <View style={styles.placeholder} />}
      </ScrollView>
    );
  }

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

function DestinationChip({ destination, onPick, width, unit }) {
  const { colors } = useTheme();
  const { name, count } = destination;
  return (
    <PressableScale
      onPress={() => onPick(name)}
      scaleTo={0.96}
      style={[
        styles.chip,
        width ? { width, paddingHorizontal: 8, justifyContent: 'center' } : null,
        { backgroundColor: colors.home.chipBg, borderColor: colors.home.chipBorder },
      ]}
      accessibilityRole="button"
      accessibilityLabel={`${name}, ${count} ${unit}${count === 1 ? '' : 's'}`}
    >
      <Text
        style={[styles.name, { color: colors.ink }, width ? styles.shrink : null]}
        numberOfLines={1}
        adjustsFontSizeToFit={Boolean(width)}
        minimumFontScale={0.8}
      >
        {name}
      </Text>
      <Text style={[styles.count, { color: colors.textMuted }]}>{count}</Text>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: GAP },
  placeholder: { height: 38 },
  shrink: { flexShrink: 1 },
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
