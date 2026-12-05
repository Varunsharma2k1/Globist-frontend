import React from 'react';
import { View, StyleSheet } from 'react-native';
import Skeleton from '../../../../components/Skeleton';
import { PAD, GAP, SECTION_GAP } from './layout';
import { CARD_W, CARD_H } from './HappeningCard';

/** Placeholders at the final sizes, so nothing jumps when data lands. */
export default function HomeSkeleton() {
  return (
    <View style={styles.wrap}>
      <Skeleton width={260} height={30} />
      <Skeleton width={160} height={18} style={styles.sub} />
      <Skeleton width="100%" height={170} radius={26} style={styles.big} />
      {[0, 1].map((r) => (
        <View key={r} style={styles.row}>
          <Skeleton width="48%" height={150} radius={24} />
          <Skeleton width="48%" height={150} radius={24} />
        </View>
      ))}
      <Skeleton width={200} height={30} style={{ marginTop: SECTION_GAP }} />
      <View style={[styles.row, styles.strip]}>
        <Skeleton width={CARD_W} height={CARD_H} radius={24} />
        <Skeleton width={CARD_W} height={CARD_H} radius={24} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingHorizontal: PAD, overflow: 'hidden' },
  sub: { marginTop: 4 },
  big: { marginTop: 16 },
  row: { flexDirection: 'row', justifyContent: 'space-between', marginTop: GAP },
  strip: { justifyContent: 'flex-start', gap: GAP, marginTop: 16 },
});
