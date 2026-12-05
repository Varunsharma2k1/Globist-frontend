import React, { memo, useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { Canvas, Rect, LinearGradient, vec } from '@shopify/react-native-skia';

/**
 * A smooth vertical fade over a photo (no hard edge, unlike a flat
 * semi-transparent View). `stops` are [position 0-1, rgba color] pairs from
 * top to bottom. Draws once per size; pointer events pass through.
 */
function GradientScrim({ stops, style }) {
  const [size, setSize] = useState(null);
  return (
    <View
      style={[StyleSheet.absoluteFill, style]}
      pointerEvents="none"
      onLayout={(e) => setSize(e.nativeEvent.layout)}
    >
      {size ? (
        <Canvas style={StyleSheet.absoluteFill}>
          <Rect x={0} y={0} width={size.width} height={size.height}>
            <LinearGradient
              start={vec(0, 0)}
              end={vec(0, size.height)}
              positions={stops.map((s) => s[0])}
              colors={stops.map((s) => s[1])}
            />
          </Rect>
        </Canvas>
      ) : null}
    </View>
  );
}

export default memo(GradientScrim);
