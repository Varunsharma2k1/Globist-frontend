import React, { useState } from 'react';
import { View, StyleSheet } from 'react-native';

const DASH = 6;
const GAP = 4;

/**
 * A dashed line drawn as small Views (borderStyle 'dashed' looks different
 * on Android), so it matches on both platforms. Fills its parent's width.
 */
export default function DashLine({ color, thickness = 2, style }) {
  const [width, setWidth] = useState(0);
  const count = Math.max(0, Math.floor((width + GAP) / (DASH + GAP)));
  return (
    <View
      style={[styles.row, { height: thickness }, style]}
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      accessible={false}
    >
      {Array.from({ length: count }, (_, i) => (
        <View key={i} style={{ width: DASH, height: thickness, backgroundColor: color }} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between', overflow: 'hidden' },
});
