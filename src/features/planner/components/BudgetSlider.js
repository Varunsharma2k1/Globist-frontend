import React, { useCallback, useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  clamp,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { useTheme } from '../../../hooks/useTheme';
import { FONTS, SPACING } from '../../../theme';
import { MOTION } from '../../../theme/apple';

const THUMB = 28;
const TRACK = 6;

/**
 * Budget per person: a custom slider (Gesture Handler + Reanimated, no
 * native dependency). Snaps to `step`; the far right means "any budget"
 * (value 0). The label updates live, only when the snapped value changes.
 */
export default function BudgetSlider({ value, onChange, min = 3000, max = 60000, step = 1000 }) {
  const { colors } = useTheme();
  const [width, setWidth] = useState(0);
  const [live, setLive] = useState(value);
  const steps = Math.round((max - min) / step) + 1; // last step = "Any"
  const toIndex = (v) => (v ? Math.round((v - min) / step) : steps - 1);
  const x = useSharedValue(0);
  const start = useSharedValue(0);
  const lastIndex = useSharedValue(toIndex(value));
  const span = Math.max(1, width - THUMB);

  const indexToValue = useCallback(
    (i) => (i >= steps - 1 ? 0 : min + i * step),
    [min, step, steps]
  );
  const report = useCallback((i) => setLive(indexToValue(i)), [indexToValue]);
  const commit = useCallback((i) => onChange(indexToValue(i)), [indexToValue, onChange]);

  const onLayout = (e) => {
    const w = e.nativeEvent.layout.width;
    setWidth(w);
    x.value = ((w - THUMB) * toIndex(value)) / (steps - 1);
  };

  const pan = Gesture.Pan()
    .hitSlop({ vertical: 16 })
    .minDistance(0)
    .onBegin((e) => {
      start.value = clamp(e.x - THUMB / 2, 0, span);
      x.value = start.value;
    })
    .onUpdate((e) => {
      x.value = clamp(start.value + e.translationX, 0, span);
      const i = Math.round((x.value / span) * (steps - 1));
      if (i !== lastIndex.value) {
        lastIndex.value = i;
        scheduleOnRN(report, i);
      }
    })
    .onFinalize(() => {
      const i = Math.round((x.value / span) * (steps - 1));
      lastIndex.value = i;
      x.value = withSpring((i / (steps - 1)) * span, MOTION.moveSpring);
      scheduleOnRN(report, i);
      scheduleOnRN(commit, i);
    });

  const thumb = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
  const fill = useAnimatedStyle(() => ({ width: x.value + THUMB / 2 }));
  const label = live ? `Up to ₹${live.toLocaleString('en-IN')}` : 'Any budget';

  return (
    <View>
      <View style={styles.labels}>
        <Text style={[styles.value, { color: colors.ink }]} accessibilityLiveRegion="polite">
          {label}
        </Text>
        <Text style={[styles.per, { color: colors.textMuted }]}>per person</Text>
      </View>
      <GestureDetector gesture={pan}>
        <View
          style={styles.area}
          onLayout={onLayout}
          accessible
          accessibilityRole="adjustable"
          accessibilityLabel="Budget per person"
          accessibilityValue={{ text: label }}
          onAccessibilityAction={(e) => {
            const i = toIndex(live);
            const next =
              e.nativeEvent.actionName === 'increment'
                ? Math.min(i + 1, steps - 1)
                : Math.max(i - 1, 0);
            x.value = (next / (steps - 1)) * span;
            report(next);
            commit(next);
          }}
          accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        >
          <View style={[styles.track, { backgroundColor: colors.surfaceMuted }]} />
          <Animated.View style={[styles.fill, { backgroundColor: colors.ink }, fill]} />
          <Animated.View
            style={[
              styles.thumb,
              { backgroundColor: colors.surface, borderColor: colors.ink },
              thumb,
            ]}
          />
        </View>
      </GestureDetector>
      <View style={styles.ends}>
        <Text style={[styles.end, { color: colors.textMuted }]}>₹{(min / 1000).toFixed(0)}k</Text>
        <Text style={[styles.end, { color: colors.textMuted }]}>Any</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  labels: { flexDirection: 'row', alignItems: 'baseline', gap: 6, marginBottom: SPACING.sm },
  value: { ...FONTS.heading, fontSize: 20 },
  per: { ...FONTS.body, fontSize: 13 },
  area: { height: THUMB + 12, justifyContent: 'center' },
  track: { height: TRACK, borderRadius: TRACK / 2, marginHorizontal: THUMB / 2 },
  fill: { position: 'absolute', left: 0, height: TRACK, borderRadius: TRACK / 2 },
  thumb: {
    position: 'absolute',
    left: 0,
    width: THUMB,
    height: THUMB,
    borderRadius: THUMB / 2,
    borderWidth: 2,
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  ends: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 2 },
  end: { ...FONTS.body, fontSize: 12 },
});
