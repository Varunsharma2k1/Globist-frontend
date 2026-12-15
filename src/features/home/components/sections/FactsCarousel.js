import React from 'react';
import { View, Text, ScrollView, StyleSheet } from 'react-native';
import { Sparkles } from 'lucide-react-native';
import FactCard, { FACT_CARD_W } from '../../../facts/components/FactCard';
import { useTheme } from '../../../../hooks/useTheme';
import { PAD, T } from './layout';

const GAP = 10;

/**
 * "Did you know?": a short strip of small fact cards about places, right
 * above Question of the day (kept short so that card still shows on the
 * first screen). Tapping a card opens its full story. Hidden while empty.
 */
export default function FactsCarousel({ facts, onOpen }) {
  const { colors } = useTheme();
  if (!facts?.length) return null;
  return (
    <View>
      <View style={styles.head}>
        <View style={styles.headLeft}>
          <Sparkles size={14} color={colors.accent} strokeWidth={2.4} />
          <Text style={[T.tag, { color: colors.accent }]} accessibilityRole="header">
            DID YOU KNOW?
          </Text>
        </View>
        <Text style={[T.tileSub, { color: colors.textMuted }]}>New facts every day</Text>
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        snapToInterval={FACT_CARD_W + GAP}
        decelerationRate="fast"
        contentContainerStyle={styles.row}
      >
        {facts.map((f, i) => (
          <FactCard
            key={f.id}
            fact={f}
            index={i}
            total={facts.length}
            onPress={() => onOpen(f, i, facts)}
          />
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: PAD,
    marginBottom: 10,
  },
  headLeft: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  row: { paddingHorizontal: PAD, gap: GAP, paddingBottom: 10, paddingTop: 2 },
});
