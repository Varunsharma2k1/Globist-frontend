import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { View, Animated, StyleSheet } from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import CarouselCard from './CarouselCard';
import { CAROUSEL_SLIDES } from '../data/carouselSlides';
import { SPACING } from '../../../theme';

const AUTO_ADVANCE_MS = 2000; // lively: a new slide every 2 s
const CARD_WIDTH_RATIO = 0.57; // of the screen width (a touch smaller, so Question of the day fits)
const CARD_ASPECT = 1.25; // height / width
const GAP = 14;

const COUNT = CAROUSEL_SLIDES.length;
// The slides repeated many times, starting in the middle, so the carousel
// feels endless. It used to be 3 copies plus a silent jump back to the
// middle one at each wrap (Explore → Kalpa); that jump fired the moment
// Kalpa landed and showed as a flash. With 200 copies (1,000 cards, ~33 min
// of auto-advance either way) a jump is only needed after a very long time,
// and then only while Home is off screen (see below). The list only renders
// the few cards near the screen, so the length costs nothing.
const REPEATS = 200;
const LOOPED = Array.from({ length: REPEATS }, () => CAROUSEL_SLIDES).flat();
const MIDDLE = COUNT * Math.floor(REPEATS / 2); // first card of the middle copy
const EDGE = COUNT * 10; // this close to either end counts as "near the end"

/**
 * Endless, centre-focused carousel at the top of Home: tall framed cards, the
 * middle one large and lifted with its neighbours peeking in smaller on each
 * side. Auto-advances every few seconds, pauses while dragging or when Home
 * isn't focused. Tapping a card calls `onSlidePress(slide)`.
 */
export default function HomeCarousel({ onSlidePress, onActiveChange }) {
  const isFocused = useIsFocused();
  const listRef = useRef(null);
  const scrollX = useRef(new Animated.Value(0)).current;
  const offsetRef = useRef(0);
  const [width, setWidth] = useState(0);
  const [active, setActive] = useState(0);
  const [dragging, setDragging] = useState(false);
  // Tell Home which slide is showing (it tints the page behind the header).
  useEffect(() => {
    onActiveChange?.(active);
  }, [active, onActiveChange]);

  const cardWidth = Math.round(width * CARD_WIDTH_RATIO);
  const cardHeight = Math.round(cardWidth * CARD_ASPECT);
  const itemWidth = cardWidth + GAP;
  const sidePad = (width - cardWidth) / 2;

  // Near either end of the long list: jump back to the same slide in the
  // middle copy (it looks identical). Only done while Home is off screen.
  const recenter = useCallback(() => {
    if (!itemWidth) return;
    const index = Math.round(offsetRef.current / itemWidth);
    if (index >= EDGE && index < LOOPED.length - EDGE) return;
    const target = MIDDLE + (((index % COUNT) + COUNT) % COUNT);
    listRef.current?.scrollToOffset({ offset: target * itemWidth, animated: false });
    offsetRef.current = target * itemWidth;
  }, [itemWidth]);

  useEffect(() => {
    if (!isFocused) recenter();
  }, [isFocused, recenter]);

  // The list opens on the middle copy (initialScrollIndex). Remember that
  // position now, in case no scroll event reports it before the first
  // auto-advance (which would otherwise start counting from card 0).
  useEffect(() => {
    if (itemWidth && offsetRef.current === 0) offsetRef.current = MIDDLE * itemWidth;
  }, [itemWidth]);

  useEffect(() => {
    if (!itemWidth || dragging || !isFocused) return undefined;
    const timer = setTimeout(() => {
      const index = Math.round(offsetRef.current / itemWidth);
      listRef.current?.scrollToOffset({ offset: (index + 1) * itemWidth, animated: true });
    }, AUTO_ADVANCE_MS);
    return () => clearTimeout(timer);
    // `active` changes after every slide, which re-arms the timer.
  }, [itemWidth, dragging, isFocused, active]);

  const onScroll = useMemo(
    () =>
      Animated.event([{ nativeEvent: { contentOffset: { x: scrollX } } }], {
        useNativeDriver: true,
        listener: (e) => {
          offsetRef.current = e.nativeEvent.contentOffset.x;
          if (!itemWidth) return;
          const logical = ((Math.round(offsetRef.current / itemWidth) % COUNT) + COUNT) % COUNT;
          setActive((prev) => (prev === logical ? prev : logical));
        },
      }),
    [scrollX, itemWidth]
  );

  const renderItem = ({ item, index }) => (
    <CarouselCard
      item={item}
      index={index}
      scrollX={scrollX}
      cardWidth={cardWidth}
      cardHeight={cardHeight}
      itemWidth={itemWidth}
      gap={GAP}
      isActive={index % COUNT === active}
      onPress={() => onSlidePress(item)}
    />
  );

  return (
    <View
      style={styles.container}
      onLayout={(e) => setWidth(Math.round(e.nativeEvent.layout.width))}
    >
      {width > 0 && (
        <Animated.FlatList
          ref={listRef}
          data={LOOPED}
          keyExtractor={(_, index) => String(index)}
          renderItem={renderItem}
          horizontal
          showsHorizontalScrollIndicator={false}
          snapToInterval={itemWidth}
          snapToAlignment="start"
          decelerationRate="fast"
          disableIntervalMomentum
          contentContainerStyle={{ paddingHorizontal: sidePad, paddingVertical: SPACING.sm }}
          style={{ height: cardHeight + SPACING.sm * 2 + 18 }}
          initialScrollIndex={MIDDLE}
          // Render just the cards near the screen (the default renders ~20
          // screens' worth, each with its own zoom animation).
          windowSize={5}
          getItemLayout={(_, index) => ({ length: itemWidth, offset: itemWidth * index, index })}
          onScroll={onScroll}
          scrollEventThrottle={16}
          onScrollBeginDrag={() => setDragging(true)}
          onMomentumScrollEnd={() => setDragging(false)}
        />
      )}

      <View style={styles.dots} pointerEvents="none">
        {CAROUSEL_SLIDES.map((slide, i) => (
          <View key={slide.id} style={[styles.dot, i === active && styles.dotActive]} />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { width: '100%' },
  dots: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
    marginTop: SPACING.xs,
    marginBottom: SPACING.sm,
  },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: 'rgba(0, 0, 0, 0.16)' },
  dotActive: { width: 18, backgroundColor: 'rgba(0, 0, 0, 0.55)' },
});
