import React, { useEffect } from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { ChevronRight } from 'lucide-react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  useReducedMotion,
} from 'react-native-reanimated';
import { useTheme } from '../../../../hooks/useTheme';
import { FONTS, SPACING, RADIUS } from '../../../../theme';
import { STAGES, stageIndex } from '../myPlans/stages';

const NEXT_STEP = {
  idea: 'Add a trip or two to the shortlist',
  places: 'Vote on the shortlist, or start a quick poll',
  vote: 'Everyone votes, then pick the winner',
  book: 'Everyone books their own seat',
  go: 'All set. Have a great trip',
};

/** Where a plan is, the same way the My plans list works it out. */
export function planStage(plan) {
  if (plan.decided?.item) return 'book';
  if (plan.poll?.status === 'open') return 'vote';
  return plan.items?.length ? 'places' : 'idea';
}

/**
 * The plan's journey, Idea → Places → Vote → Book → Go: the line fills up
 * to where the group is (easing along when it moves on), the current step
 * is marked, and a line under it says what to do next.
 */
export default function PlanJourney({ stage, action }) {
  const { colors } = useTheme();
  const reduce = useReducedMotion();
  const at = stageIndex(stage);
  const tone = colors.plans[STAGES[at].colorKey];
  const fill = useSharedValue(0);

  useEffect(() => {
    const to = at / (STAGES.length - 1);
    fill.value = reduce ? to : withTiming(to, { duration: 420, easing: Easing.out(Easing.cubic) });
  }, [at, fill, reduce]);

  const fillStyle = useAnimatedStyle(() => ({ width: `${fill.value * 80}%` }));

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: colors.plans.bannerBg, borderColor: colors.plans.bannerBorder },
      ]}
      accessible
      accessibilityLabel={`Plan stage: ${STAGES[at].label}, step ${at + 1} of ${STAGES.length}. Next: ${NEXT_STEP[stage]}`}
    >
      <View style={styles.track}>
        <View style={[styles.line, { backgroundColor: colors.plans.trailDot }]} />
        <Animated.View style={[styles.line, styles.fill, { backgroundColor: tone }, fillStyle]} />
        <View style={styles.dots}>
          {STAGES.map((s, i) => (
            <View key={s.key} style={styles.step}>
              <View style={styles.dotBox}>
                <View
                  style={[
                    i === at ? styles.current : styles.dot,
                    { backgroundColor: i <= at ? tone : colors.plans.trailDot },
                  ]}
                />
              </View>
              <Text
                style={[
                  styles.label,
                  { color: i === at ? tone : colors.textMuted },
                  i === at && styles.labelOn,
                ]}
                maxFontSizeMultiplier={1.3}
              >
                {s.label}
              </Text>
            </View>
          ))}
        </View>
      </View>
      <Text style={[styles.next, { color: colors.ink }]}>{NEXT_STEP[stage]}</Text>
      {action ? (
        <Pressable
          onPress={action.onPress}
          accessibilityRole="button"
          style={({ pressed }) => [
            styles.cta,
            { backgroundColor: colors.ink },
            pressed && { opacity: 0.85, transform: [{ scale: 0.98 }] },
          ]}
        >
          <Text style={[styles.ctaText, { color: colors.inkContrast }]}>{action.label}</Text>
          <ChevronRight size={16} color={colors.inkContrast} />
        </Pressable>
      ) : null}
    </View>
  );
}

const DOT_BOX = 22;
const styles = StyleSheet.create({
  card: {
    borderRadius: RADIUS.md,
    borderWidth: 1,
    paddingHorizontal: SPACING.md,
    paddingTop: SPACING.md,
    paddingBottom: SPACING.md - 2,
    marginTop: SPACING.md,
  },
  track: { justifyContent: 'center' },
  // The line runs between the first and last dot centres.
  line: {
    position: 'absolute',
    top: DOT_BOX / 2 - 1.5,
    left: '10%',
    right: '10%',
    height: 3,
    borderRadius: 2,
  },
  fill: { right: undefined }, // its width: 0–80% (the span between the end dots)
  dots: { flexDirection: 'row' },
  step: { flex: 1, alignItems: 'center' },
  dotBox: { width: DOT_BOX, height: DOT_BOX, alignItems: 'center', justifyContent: 'center' },
  dot: { width: 10, height: 10, borderRadius: 5 },
  current: { width: 16, height: 16, borderRadius: 8 },
  label: { ...FONTS.body, fontSize: 12, lineHeight: 16, marginTop: 4 },
  labelOn: { ...FONTS.semibold },
  cta: {
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    height: 38,
    paddingHorizontal: SPACING.md,
    borderRadius: RADIUS.pill,
    marginTop: SPACING.sm + 2,
  },
  ctaText: { ...FONTS.semibold, fontSize: 14 },
  next: {
    ...FONTS.semibold,
    fontSize: 14,
    lineHeight: 19,
    marginTop: SPACING.sm + 2,
    textAlign: 'center',
  },
});
