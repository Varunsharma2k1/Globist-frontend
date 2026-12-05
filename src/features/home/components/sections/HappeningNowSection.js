import React from 'react';
import { View, FlatList, StyleSheet } from 'react-native';
import SectionTitle from './SectionTitle';
import HappeningCard, { CARD_W } from './HappeningCard';
import { PAD, GAP } from './layout';

/** "Happening now" across India: a snapping strip of up to 8 cards. Hidden when empty. */
export default function HappeningNowSection({ items, onOpen, onSeeAll }) {
  if (!items?.length) return null;
  return (
    <View>
      <SectionTitle title="Happening now" onSeeAll={onSeeAll} />
      <FlatList
        horizontal
        data={items}
        keyExtractor={(i) => i.id}
        renderItem={({ item }) => <HappeningCard item={item} onPress={onOpen} />}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.rail}
        ItemSeparatorComponent={Gap}
        snapToInterval={CARD_W + GAP}
        decelerationRate="fast"
        initialNumToRender={3}
        windowSize={3}
      />
    </View>
  );
}

const Gap = () => <View style={{ width: GAP }} />;

const styles = StyleSheet.create({
  rail: { paddingHorizontal: PAD },
});
