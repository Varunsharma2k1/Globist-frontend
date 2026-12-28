import React, { useMemo } from 'react';
import { View, FlatList, StyleSheet } from 'react-native';
import SectionTitle from './SectionTitle';
import { useAutoLoop } from './useAutoLoop';
import HappeningCard, { CARD_W } from './HappeningCard';
import { PAD, GAP } from './layout';

const STEP = CARD_W + GAP;

/**
 * "Happening now" across India: up to 8 cards that slide along by
 * themselves in a loop (see useAutoLoop); swipe to browse. Hidden when empty.
 */
export default function HappeningNowSection({ items, onOpen, onSeeAll }) {
  const count = items?.length || 0;
  const { copies, scrollProps } = useAutoLoop(count, STEP);
  // The loop's copy gets its own keys and is hidden from screen readers.
  const data = useMemo(
    () => copies.flatMap((copy) => (items || []).map((item) => ({ item, copy }))),
    [items, copies.length] // eslint-disable-line react-hooks/exhaustive-deps
  );
  if (!count) return null;
  return (
    <View>
      <SectionTitle title="Happening now" onSeeAll={onSeeAll} />
      <FlatList
        {...scrollProps}
        horizontal
        data={data}
        keyExtractor={(d) => `${d.item.id}-${d.copy}`}
        renderItem={({ item: d }) => (
          <View
            accessibilityElementsHidden={d.copy === 1}
            importantForAccessibility={d.copy === 1 ? 'no-hide-descendants' : 'auto'}
          >
            <HappeningCard item={d.item} onPress={onOpen} />
          </View>
        )}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.rail}
        ItemSeparatorComponent={Gap}
        snapToInterval={STEP}
        decelerationRate="fast"
        initialNumToRender={3}
        windowSize={5}
      />
    </View>
  );
}

const Gap = () => <View style={{ width: GAP }} />;

const styles = StyleSheet.create({
  rail: { paddingHorizontal: PAD },
});
