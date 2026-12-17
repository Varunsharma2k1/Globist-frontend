import React, { useEffect, useState } from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
  useReducedMotion,
  FadeIn,
} from 'react-native-reanimated';
import PressableScale from '../../../../components/PressableScale';
import { useTheme } from '../../../../hooks/useTheme';
import { FONTS } from '../../../../theme';
import { endsIn, MAX_SCALE } from './stages';

/** Gold dot that breathes (still under Reduce Motion). */
function LiveDot() {
  const { colors } = useTheme();
  const reduce = useReducedMotion();
  const o = useSharedValue(1);
  useEffect(() => {
    if (!reduce) o.value = withRepeat(withTiming(0.3, { duration: 900 }), -1, true);
  }, [reduce, o]);
  const style = useAnimatedStyle(() => ({ opacity: o.value }));
  return <Animated.View style={[styles.dot, { backgroundColor: colors.plans.liveDot }, style]} />;
}

/**
 * An open vote I haven't voted in yet. Tap an option to vote; the
 * percentages show only after that (no bandwagon). Tap the top line to open
 * the plan.
 */
export default function LiveVoteBanner({ poll, onVote, onOpen }) {
  const { colors } = useTheme();
  const p = colors.plans;
  const voted = Boolean(poll.myVote);
  const [, tick] = useState(0);
  useEffect(() => {
    const t = setInterval(() => tick((n) => n + 1), 60 * 1000); // keep "ends in" fresh
    return () => clearInterval(t);
  }, []);

  return (
    <View style={[styles.card, { backgroundColor: p.bannerBg, borderColor: p.bannerBorder }]}>
      <Pressable
        onPress={onOpen}
        style={styles.top}
        accessibilityRole="button"
        accessibilityLabel={`Live vote in ${poll.planName}, ${endsIn(poll.endsAt)}. Open the plan`}
      >
        <LiveDot />
        <Text
          style={[styles.kicker, { color: p.pillText }]}
          numberOfLines={1}
          maxFontSizeMultiplier={MAX_SCALE}
        >
          {`Live vote · ${poll.planName}`}
        </Text>
        <Text style={[styles.ends, { color: colors.textMuted }]} maxFontSizeMultiplier={MAX_SCALE}>
          {endsIn(poll.endsAt)}
        </Text>
      </Pressable>
      <Text style={[styles.question, { color: colors.heading }]} maxFontSizeMultiplier={MAX_SCALE}>
        {poll.question}
      </Text>
      <View style={styles.options}>
        {poll.options.map((o) => {
          const mine = poll.myVote === o.id;
          return (
            <PressableScale
              key={o.id}
              onPress={() => onVote(o.id)}
              disabled={voted}
              scaleTo={0.97}
              style={[
                styles.chip,
                {
                  borderColor: mine ? colors.accent : colors.home.chipBorder,
                  backgroundColor: mine ? colors.accentSoft : colors.home.chipBg,
                  opacity: voted && !mine ? 0.6 : 1,
                },
              ]}
              accessibilityRole="button"
              accessibilityState={{ selected: mine, disabled: voted }}
              accessibilityLabel={
                voted && o.pct != null
                  ? `${o.label}, ${o.pct} percent${mine ? ', your vote' : ''}`
                  : `Vote ${o.label}`
              }
            >
              <Text
                style={[styles.chipText, { color: colors.heading }]}
                numberOfLines={1}
                maxFontSizeMultiplier={MAX_SCALE}
              >
                {o.label}
              </Text>
              {voted && o.pct != null ? (
                <Animated.Text
                  entering={FadeIn.duration(250)}
                  style={[styles.pct, { color: mine ? colors.accent : colors.home.pctIdle }]}
                  maxFontSizeMultiplier={MAX_SCALE}
                >
                  {`${o.pct}%`}
                </Animated.Text>
              ) : null}
            </PressableScale>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 18, borderWidth: 1, padding: 16 },
  top: { flexDirection: 'row', alignItems: 'center' },
  dot: { width: 8, height: 8, borderRadius: 4, marginRight: 8 },
  kicker: { ...FONTS.semibold, fontSize: 12, lineHeight: 16, flex: 1 },
  ends: { ...FONTS.body, fontSize: 12, lineHeight: 16, marginLeft: 8 },
  question: { ...FONTS.heading, fontSize: 17, lineHeight: 22, marginTop: 8 },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 14,
    minHeight: 40,
    maxWidth: '100%',
  },
  chipText: { ...FONTS.semibold, fontSize: 14, lineHeight: 19, flexShrink: 1 },
  pct: { ...FONTS.semibold, fontSize: 13, marginLeft: 8 },
});
