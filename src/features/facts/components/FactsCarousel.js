import React, { useCallback, useState } from 'react';
import { View, Text, FlatList, StyleSheet, useWindowDimensions } from 'react-native';
import { Image } from 'expo-image';
import PressableScale from '../../../components/PressableScale';
import { useTheme } from '../../../hooks/useTheme';
import SectionTitle from '../../home/components/sections/SectionTitle';
import PagerDots from '../../home/components/sections/PagerDots';
import { PAD, T, TITLE_SCALE } from '../../home/components/sections/layout';

const PHOTO = 104;

/**
 * "Did you know?": one fact at a time in a quiet card, swiped sideways
 * inside the card (no neighbours peeking), with page dots below. Tapping
 * opens the full story. Hidden with no facts; no dots or "1 of 1" for one.
 *
 * `inset`: side margin. The default suits an edge-to-edge screen; a screen
 * that already pads its content (Explore) passes 0. The card width is
 * measured, so it always fits.
 */
export default function FactsCarousel({ facts, onOpen, inset = PAD }) {
  const { width } = useWindowDimensions();
  const [index, setIndex] = useState(0);
  const [measured, setMeasured] = useState(0);
  const cardW = measured || width - inset * 2;
  const onEnd = useCallback(
    (e) => setIndex(Math.round(e.nativeEvent.contentOffset.x / cardW)),
    [cardW]
  );
  if (!facts?.length) return null;
  const many = facts.length > 1;

  return (
    <View>
      <SectionTitle
        title="Did you know?"
        style={[styles.title, { paddingHorizontal: inset }]}
        meta={many ? `${index + 1} of ${facts.length}` : null}
        metaLabel={many ? `Fact ${index + 1} of ${facts.length}` : undefined}
      />
      <View
        style={[styles.pager, { marginHorizontal: inset }]}
        onLayout={(e) => setMeasured(Math.round(e.nativeEvent.layout.width))}
      >
        <FlatList
          // A horizontal rail: build only what's near the screen (smoother on Android).
          initialNumToRender={3}
          windowSize={3}
          data={facts}
          keyExtractor={(f) => String(f.id)}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={onEnd}
          getItemLayout={(_, i) => ({ length: cardW, offset: cardW * i, index: i })}
          renderItem={({ item, index: i }) => (
            <FactRow fact={item} width={cardW} onPress={() => onOpen(item, i, facts)} />
          )}
        />
      </View>
      <PagerDots count={facts.length} index={index} style={styles.dots} />
    </View>
  );
}

function FactRow({ fact, width, onPress }) {
  const { colors } = useTheme();
  const h = colors.home;
  return (
    <PressableScale
      onPress={onPress}
      scaleTo={0.98}
      style={[styles.card, { width, backgroundColor: h.quiet }]}
      accessibilityRole="button"
      accessibilityLabel={`Did you know: ${fact.hook}${fact.place ? `, ${fact.place}` : ''}`}
    >
      <View style={[styles.photo, { backgroundColor: colors.feature.placeholder }]}>
        {fact.image ? (
          <Image
            source={fact.image}
            style={StyleSheet.absoluteFill}
            contentFit="cover"
            transition={200}
          />
        ) : null}
      </View>
      <View style={styles.text}>
        <Text
          style={[T.tileTitle, styles.hook, { color: h.fact }]}
          numberOfLines={3}
          maxFontSizeMultiplier={TITLE_SCALE}
        >
          {fact.hook}
        </Text>
        {fact.place ? (
          <Text
            style={[T.tileSub, styles.place, { color: h.place }]}
            numberOfLines={1}
            maxFontSizeMultiplier={TITLE_SCALE}
          >
            {fact.place}
          </Text>
        ) : null}
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  pager: { borderRadius: 22, overflow: 'hidden' },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    padding: 14,
    borderRadius: 22,
  },
  photo: { width: PHOTO, height: PHOTO, borderRadius: 16, overflow: 'hidden' },
  text: { flex: 1, gap: 6 },
  hook: { fontSize: 17, lineHeight: 23 },
  place: { fontSize: 13, lineHeight: 17 },
  title: { marginBottom: 12 },
  dots: { marginTop: 12 },
});
