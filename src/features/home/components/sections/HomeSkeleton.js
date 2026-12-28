import React from 'react';
import { View, StyleSheet } from 'react-native';
import Skeleton from '../../../../components/Skeleton';
import { PAD } from './layout';

/** Tape of the day's placeholder at its final size, so nothing jumps when /home lands. */
export default function HomeSkeleton() {
  return (
    <View style={styles.wrap}>
      <Skeleton width={200} height={30} />
      <Skeleton width="100%" height={250} radius={24} style={styles.card} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingHorizontal: PAD, overflow: 'hidden' },
  card: { marginTop: 14 },
});
