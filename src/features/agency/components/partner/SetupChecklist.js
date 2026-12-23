import React, { useEffect } from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import Animated, { useSharedValue, useAnimatedStyle, withTiming } from 'react-native-reanimated';
import { Check } from 'lucide-react-native';
import { useTheme } from '../../../../hooks/useTheme';
import { useReducedMotion } from '../../../../theme/apple';
import { SPACING, FONTS, TYPE } from '../../../../theme';
import { partnerCard } from './partnerCard';

const TOTAL = 4;

/** "Finish setup": progress bar + 4 steps. Hidden once all are done. */
export default function SetupChecklist({ steps, done }) {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const reduceMotion = useReducedMotion();
  const progress = useSharedValue(done / TOTAL);

  useEffect(() => {
    progress.value = reduceMotion ? done / TOTAL : withTiming(done / TOTAL, { duration: 500 });
  }, [done, reduceMotion, progress]);
  const fill = useAnimatedStyle(() => ({ width: `${progress.value * 100}%` }));

  if (done >= TOTAL) return null;
  return (
    <View style={styles.card}>
      <View style={styles.head}>
        <Text style={styles.title}>Finish setup</Text>
        <Text style={styles.count}>
          {done} of {TOTAL}
        </Text>
      </View>
      <View style={styles.track} accessibilityLabel={`${done} of ${TOTAL} steps done`}>
        <Animated.View style={[styles.fill, fill]} />
      </View>
      <View style={styles.steps}>
        {steps.map((s) => (
          <SetupStep key={s.id} step={s} styles={styles} colors={colors} />
        ))}
      </View>
    </View>
  );
}

function SetupStep({ step, styles, colors }) {
  const dotStyle = step.done ? styles.dotDone : step.next ? styles.dotNext : styles.dotIdle;
  const labelStyle = step.done ? styles.labelDone : step.next ? styles.labelNext : styles.labelIdle;
  const content = (
    <>
      <View style={[styles.dot, dotStyle]}>
        {step.done ? <Check size={12} color={colors.success} strokeWidth={3} /> : null}
      </View>
      <Text style={[styles.label, labelStyle]} numberOfLines={2}>
        {step.label}
      </Text>
      {!step.done && step.action ? <Text style={styles.action}>{step.action}</Text> : null}
      {!step.done && step.waiting ? <Text style={styles.waiting}>{step.waiting}</Text> : null}
    </>
  );
  if (step.done || !step.action) {
    return (
      <View
        style={styles.step}
        accessibilityLabel={`${step.label}, ${step.done ? 'done' : step.waiting || 'to do'}`}
      >
        {content}
      </View>
    );
  }
  return (
    <Pressable
      style={({ pressed }) => [styles.step, pressed && { opacity: 0.6 }]}
      onPress={step.onPress}
      hitSlop={4}
      accessibilityRole="button"
      accessibilityLabel={`${step.label}, ${step.action}`}
    >
      {content}
    </Pressable>
  );
}

function getStyles(colors) {
  return StyleSheet.create({
    card: { ...partnerCard(colors), padding: SPACING.md, marginTop: SPACING.md },
    head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    title: { ...FONTS.heading, ...TYPE.headline, color: colors.ink },
    count: { ...FONTS.body, ...TYPE.subhead, color: colors.textMuted },
    track: {
      height: 4,
      borderRadius: 2,
      backgroundColor: colors.surfaceMuted,
      marginTop: SPACING.sm + 4,
      overflow: 'hidden',
    },
    fill: { height: 4, borderRadius: 2, backgroundColor: colors.accent },
    steps: { marginTop: SPACING.md, gap: SPACING.sm + 4 },
    step: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm + 4, minHeight: 28 },
    dot: {
      width: 20,
      height: 20,
      borderRadius: 10,
      alignItems: 'center',
      justifyContent: 'center',
    },
    dotDone: { backgroundColor: colors.successBg },
    dotNext: { borderWidth: 1.5, borderColor: colors.accent },
    dotIdle: { borderWidth: 1.5, borderColor: colors.divider },
    label: { flex: 1, ...TYPE.body },
    labelDone: { ...FONTS.body, color: colors.textMuted },
    labelNext: { ...FONTS.heading, color: colors.ink },
    labelIdle: { ...FONTS.body, color: colors.text },
    action: { ...FONTS.heading, ...TYPE.subhead, color: colors.accent },
    waiting: { ...FONTS.body, ...TYPE.subhead, color: colors.textMuted },
  });
}
