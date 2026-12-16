import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Image } from 'expo-image';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Skeleton from '../../../components/Skeleton';

// Placeholder shapes on video read best as soft white, not the app's grey.
const SHADE = 'rgba(255, 255, 255, 0.18)';

/**
 * What a tape shows while it's still loading: its thumbnail (if we already
 * have it, e.g. from the notification you tapped), dimmed, with grey shapes
 * where the creator, caption and action buttons will appear. Same layout as
 * a loaded tape, so nothing jumps when the real one arrives.
 */
export default function ReelLoadingSkeleton({ thumb, background }) {
  const insets = useSafeAreaInsets();
  const bottom = insets.bottom + 28;

  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: background }]}>
      {thumb ? (
        <Image
          source={{ uri: thumb }}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          cachePolicy="memory-disk" // already loaded by the notification row
        />
      ) : null}
      <View style={[StyleSheet.absoluteFill, styles.dim]} />

      {/* Right: like, comment, share, more */}
      <View style={[styles.rail, { bottom: bottom + 64 }]}>
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} width={34} height={34} radius={17} style={styles.shade} />
        ))}
      </View>

      {/* Bottom left: creator face + name, then two caption lines */}
      <View style={[styles.info, { bottom }]}>
        <View style={styles.creator}>
          <Skeleton width={36} height={36} radius={18} style={styles.shade} />
          <Skeleton width={120} height={12} radius={6} style={styles.shade} />
        </View>
        <Skeleton width={230} height={10} radius={5} style={styles.shade} />
        <Skeleton width={160} height={10} radius={5} style={styles.shade} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  dim: { backgroundColor: 'rgba(0, 0, 0, 0.25)' },
  shade: { backgroundColor: SHADE },
  rail: { position: 'absolute', right: 14, gap: 22, alignItems: 'center' },
  info: { position: 'absolute', left: 16, gap: 10 },
  creator: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 4 },
});
