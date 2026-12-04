import React, { useEffect, useRef, useState } from 'react';
import { View, FlatList, Image, AccessibilityInfo, StyleSheet } from 'react-native';
import { SPACING } from '../../../theme';

const EVERY_MS = 2000;

/**
 * The agency's trip photos, sliding on their own in an endless loop (the
 * first photo is repeated at the end, and the list jumps back to it
 * unseen). Swiping pauses the slideshow for a moment; with "Reduce motion"
 * on it never moves by itself. Dots show where you are.
 */
export default function PhotoCarousel({ photos, width, height }) {
  const list = useRef(null);
  const [index, setIndex] = useState(0);
  const [still, setStill] = useState(false);
  const pausedUntil = useRef(0);
  const looped = photos.length > 1 ? [...photos, photos[0]] : photos;

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled()
      .then(setStill)
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (photos.length < 2 || still) return undefined;
    const timer = setInterval(() => {
      if (Date.now() < pausedUntil.current) return;
      setIndex((i) => {
        const next = i + 1;
        list.current?.scrollToOffset({ offset: next * width, animated: true });
        return next;
      });
    }, EVERY_MS);
    return () => clearInterval(timer);
  }, [photos.length, still, width]);

  // Landed on the repeated first photo: jump back to the real one.
  const onSettle = (e) => {
    const i = Math.round(e.nativeEvent.contentOffset.x / width);
    if (i >= photos.length) {
      list.current?.scrollToOffset({ offset: 0, animated: false });
      setIndex(0);
    } else setIndex(i);
  };

  const active = index % photos.length;

  return (
    <View style={{ width, height }}>
      <FlatList
        ref={list}
        data={looped}
        keyExtractor={(uri, i) => `${i}-${uri}`}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
        onScrollBeginDrag={() => {
          pausedUntil.current = Date.now() + EVERY_MS * 2;
        }}
        onMomentumScrollEnd={onSettle}
        renderItem={({ item, index: i }) => (
          <Image
            source={{ uri: item }}
            style={{ width, height }}
            resizeMode="cover"
            accessibilityLabel={`Trip photo ${(i % photos.length) + 1} of ${photos.length}`}
          />
        )}
      />
      {photos.length > 1 ? (
        <View style={styles.dots} pointerEvents="none">
          {photos.map((uri, i) => (
            <View key={`${i}-${uri}`} style={[styles.dot, i === active && styles.dotOn]} />
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  dots: {
    position: 'absolute',
    bottom: SPACING.md,
    alignSelf: 'center',
    flexDirection: 'row',
    gap: 6,
  },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.5)' },
  dotOn: { width: 16, backgroundColor: '#FFFFFF' },
});
