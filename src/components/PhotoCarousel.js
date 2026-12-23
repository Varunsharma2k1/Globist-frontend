import React, { useEffect, useRef, useState } from 'react';
import { View, FlatList, AccessibilityInfo, StyleSheet } from 'react-native';
import { Image } from 'expo-image';
import { SPACING } from '../theme';

const EVERY_MS = 3000;

/**
 * Photos sliding on their own in an endless loop (trips, stays, a business's
 * page): the first photo is repeated at the end and the list jumps back to
 * it unseen. Swiping pauses the slideshow for a moment; with "Reduce motion"
 * on it never moves by itself. Dots on a soft dark pill show where you are,
 * readable on any photo. `dotsBottom`: lift the dots (e.g. over a scrim).
 */
export default function PhotoCarousel({
  photos,
  width,
  height,
  label = 'Photo',
  dotsBottom = SPACING.md,
}) {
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
        // A horizontal rail: build only what's near the screen (smoother on Android).
        initialNumToRender={2}
        windowSize={3}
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
            contentFit="cover"
            transition={250}
            cachePolicy="memory-disk"
            accessibilityLabel={`${label} ${(i % photos.length) + 1} of ${photos.length}`}
          />
        )}
      />
      {photos.length > 1 ? (
        <View style={[styles.dots, { bottom: dotsBottom }]} pointerEvents="none">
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
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(0,0,0,0.32)', // keeps white dots readable on bright photos
  },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.55)' },
  dotOn: { width: 16, backgroundColor: '#FFFFFF' },
});
