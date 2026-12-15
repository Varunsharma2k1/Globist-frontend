import React, { useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Image } from 'expo-image';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withDelay,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import { Check, Play } from 'lucide-react-native';
import PressableScale from '../../../../components/PressableScale';
import { useTheme } from '../../../../hooks/useTheme';
import { useReducedMotion } from '../../../../theme/apple';
import { FONTS } from '../../../../theme';
import { T } from './layout';

/** Live results: one bar per place, your pick ticked; tap a row for its tapes. */
export default function QuestionResults({ question, onOpenTapes }) {
  const total = Math.max(1, question.totalVotes);
  const pcts = roundedPercents(question.options.map((o) => o.votes / total));
  return (
    <View style={styles.results}>
      {question.options.map((o, i) => (
        <ResultRow
          key={o.id}
          option={o}
          pct={pcts[i]}
          mine={o.id === question.myVote}
          index={i}
          onPress={() => onOpenTapes(o)}
        />
      ))}
    </View>
  );
}

function ResultRow({ option, pct, mine, index, onPress }) {
  const { colors } = useTheme();
  const reduce = useReducedMotion();
  const w = useSharedValue(reduce ? pct : 0);
  useEffect(() => {
    w.value = reduce
      ? pct
      : withDelay(index * 60, withTiming(pct, { duration: 650, easing: Easing.out(Easing.cubic) }));
  }, [pct, reduce, index, w]);
  const fill = useAnimatedStyle(() => ({ width: `${w.value}%` }));

  return (
    <PressableScale
      onPress={onPress}
      scaleTo={0.98}
      style={[styles.row, { backgroundColor: colors.surfaceMuted }]}
      accessibilityRole="button"
      accessibilityLabel={`${option.name}, ${pct} percent${mine ? ', your vote' : ''}. Watch tapes`}
    >
      <Animated.View
        style={[styles.fill, { backgroundColor: mine ? colors.accentFill : colors.divider }, fill]}
      />
      {option.image ? (
        <Image source={option.image} style={styles.thumb} contentFit="cover" />
      ) : null}
      <View style={styles.rowText}>
        <View style={styles.nameRow}>
          <Text style={[T.tileTitle, styles.name, { color: colors.heading }]} numberOfLines={1}>
            {option.name}
          </Text>
          {mine ? (
            <View style={[styles.check, { backgroundColor: colors.ink }]}>
              <Check size={10} color={colors.inkContrast} strokeWidth={3.5} />
            </View>
          ) : null}
        </View>
        <View style={styles.tapesLink}>
          <Play size={10} color={colors.verified} fill={colors.verified} />
          <Text style={[T.tileSub, { color: colors.verified }]}>Watch tapes</Text>
        </View>
      </View>
      <Text style={[styles.pct, { color: mine ? colors.ink : colors.textMuted }]}>{pct}%</Text>
    </PressableScale>
  );
}

/** Whole percents that add up to 100 (largest remainder). */
function roundedPercents(fracs) {
  const raw = fracs.map((x) => x * 100);
  const out = raw.map(Math.floor);
  let left = 100 - out.reduce((a, b) => a + b, 0);
  raw
    .map((x, i) => [x - Math.floor(x), i])
    .sort((a, b) => b[0] - a[0])
    .forEach(([, i]) => {
      if (left-- > 0) out[i] += 1;
    });
  return out;
}

const styles = StyleSheet.create({
  results: { marginTop: 14, gap: 8 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    height: 52,
    borderRadius: 14,
    paddingHorizontal: 8,
    overflow: 'hidden',
  },
  fill: { position: 'absolute', left: 0, top: 0, bottom: 0 },
  thumb: { width: 36, height: 36, borderRadius: 10 },
  rowText: { flex: 1 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  name: { flexShrink: 1 },
  check: { width: 16, height: 16, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  tapesLink: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 1 },
  pct: { ...FONTS.heavy, fontSize: 15, marginRight: 4 },
});
