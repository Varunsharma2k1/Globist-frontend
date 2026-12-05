import React, { forwardRef, useEffect, useImperativeHandle, useState } from 'react';
import { StyleSheet } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import GradientScrim from '../../../../components/GradientScrim';
import { useTheme } from '../../../../hooks/useTheme';

const HEIGHT = 560;

/** "#RRGGBB" + alpha -> "rgba(r,g,b,a)". */
const withAlpha = (hex, a) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
};

function Layer({ color, strength }) {
  return (
    <GradientScrim
      stops={[
        [0, withAlpha(color, strength)],
        [0.55, withAlpha(color, strength * 0.35)],
        [1, withAlpha(color, 0)],
      ]}
      style={StyleSheet.absoluteFill}
    />
  );
}

/**
 * A soft wash of the current carousel photo's colour behind the header,
 * cross-fading as the slides change (Apple Music style). Sits behind
 * everything; stronger in dark mode, gentle in light.
 */

function AmbientGlow({ initial }, ref) {
  const { colors } = useTheme();
  const [color, setColor] = useState(initial);
  // Home sets the colour through the ref, so a slide change re-renders only this.
  useImperativeHandle(ref, () => ({ set: (c) => c && setColor(c) }), []);
  const strength = colors.mode === 'dark' ? 0.55 : 0.32;
  const [pair, setPair] = useState({ from: color, to: color });
  const t = useSharedValue(1);

  useEffect(() => {
    if (!color || color === pair.to) return;
    setPair((p) => ({ from: p.to, to: color }));
    t.value = 0;
    t.value = withTiming(1, { duration: 700, easing: Easing.inOut(Easing.quad) });
  }, [color, pair.to, t]);

  const top = useAnimatedStyle(() => ({ opacity: t.value }));
  if (!color) return null;
  return (
    <Animated.View style={styles.wrap} pointerEvents="none">
      <Layer color={pair.from} strength={strength} />
      <Animated.View style={[StyleSheet.absoluteFill, top]}>
        <Layer color={pair.to} strength={strength} />
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', top: 0, left: 0, right: 0, height: HEIGHT },
});

export default forwardRef(AmbientGlow);
