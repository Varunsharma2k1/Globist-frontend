import React, { useState } from 'react';
import { View, Pressable, StyleSheet } from 'react-native';
import { Image } from 'expo-image';
import PostPhotoViewer from './PostPhotoViewer';
import { useTheme } from '../../../hooks/useTheme';
import { SPACING, RADIUS } from '../../../theme';

const GAP = 3;

/**
 * A post's photos (1 to 4) as a grid; tap one to see them full screen.
 *   1 → one wide photo
 *   2 → side by side
 *   3 → one big on the left, two stacked on the right
 *   4 → 2 × 2
 *
 * expo-image keeps photos in memory and on disk, so scrolling back up or
 * opening the post again doesn't download them again; `recyclingKey` lets a
 * recycled row in a long feed swap its photo cleanly.
 */
export default function PostPhotos({ photos }) {
  const { colors } = useTheme();
  const [open, setOpen] = useState(null); // index shown full screen, or null
  if (!photos?.length) return null;

  const tile = (index, style) => (
    <Pressable
      key={photos[index]}
      style={[styles.tile, { backgroundColor: colors.surfaceMuted }, style]}
      onPress={() => setOpen(index)}
      accessibilityRole="imagebutton"
      accessibilityLabel={`Photo ${index + 1} of ${photos.length}`}
    >
      <Image
        source={{ uri: photos[index] }}
        recyclingKey={photos[index]}
        style={StyleSheet.absoluteFill}
        contentFit="cover"
        cachePolicy="memory-disk"
        transition={150}
      />
    </Pressable>
  );

  const n = Math.min(photos.length, 4);
  let grid;
  if (n === 1) {
    grid = tile(0, styles.single);
  } else if (n === 2) {
    grid = (
      <View style={[styles.row, styles.box]}>
        {tile(0, styles.fill)}
        {tile(1, styles.fill)}
      </View>
    );
  } else if (n === 3) {
    grid = (
      <View style={[styles.row, styles.box]}>
        {tile(0, styles.fill)}
        <View style={[styles.col, styles.fill]}>
          {tile(1, styles.fill)}
          {tile(2, styles.fill)}
        </View>
      </View>
    );
  } else {
    grid = (
      <View style={[styles.col, styles.box]}>
        <View style={[styles.row, styles.fill]}>
          {tile(0, styles.fill)}
          {tile(1, styles.fill)}
        </View>
        <View style={[styles.row, styles.fill]}>
          {tile(2, styles.fill)}
          {tile(3, styles.fill)}
        </View>
      </View>
    );
  }

  return (
    <View style={styles.wrap}>
      {grid}
      <PostPhotoViewer
        photos={photos}
        index={open}
        visible={open !== null}
        onClose={() => setOpen(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginTop: SPACING.md, borderRadius: RADIUS.md, overflow: 'hidden' },
  box: { aspectRatio: 4 / 3 },
  single: { aspectRatio: 16 / 10 },
  row: { flexDirection: 'row', gap: GAP },
  col: { flexDirection: 'column', gap: GAP },
  fill: { flex: 1 },
  tile: { overflow: 'hidden' },
});
