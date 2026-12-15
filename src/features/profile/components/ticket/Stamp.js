import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { SPACING, RADIUS } from '../../../../theme';
import { T } from './styles';

/** A rotated, outlined rubber-stamp label (COMPLETED / CANCELLED). */
export default function Stamp({ label, color }) {
  return (
    <View style={styles.wrap}>
      <View style={[styles.stamp, { borderColor: color }]}>
        <Text style={[T.pill, styles.text, { color }]}>{label}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // Padding so the rotated corners never clip.
  wrap: { padding: SPACING.xs },
  stamp: {
    transform: [{ rotate: '-8deg' }],
    borderWidth: 2,
    borderRadius: RADIUS.sm,
    paddingHorizontal: SPACING.sm - 1,
    paddingVertical: SPACING.xs - 1,
  },
  text: { letterSpacing: 1.2 },
});
