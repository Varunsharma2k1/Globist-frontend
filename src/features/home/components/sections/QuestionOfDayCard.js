import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Image } from 'expo-image';
import { Flame, Clock } from 'lucide-react-native';
import PressableScale from '../../../../components/PressableScale';
import GradientScrim from '../../../../components/GradientScrim';
import { useTheme } from '../../../../hooks/useTheme';
import { TYPE } from '../../../../theme/typography';
import { FONTS } from '../../../../theme';
import QuestionResults from './QuestionResults';
import { PAD, GAP, T, TITLE_SCALE } from './layout';

/**
 * Question of the day, right below the carousel. Before you vote: four photo
 * tiles, one tap each. After: live results with percentages, your pick
 * ticked, and each place links to its tapes. A small streak pill counts the
 * days in a row you've voted. Hidden until a question loads.
 */
export default function QuestionOfDayCard({ question, streak, onVote, onOpenTapes }) {
  const { colors } = useTheme();
  if (!question?.options?.length) return null;
  const voted = Boolean(question.myVote);

  return (
    <View style={styles.outer}>
      <View style={[styles.card, { backgroundColor: colors.surface }]}>
        <View style={styles.topRow}>
          <Text style={[T.tag, { color: colors.accent }]}>QUESTION OF THE DAY</Text>
          {streak?.count > 0 ? <StreakPill count={streak.count} /> : null}
        </View>
        <Text
          style={[TYPE.section, styles.question, { color: colors.heading }]}
          maxFontSizeMultiplier={TITLE_SCALE}
          accessibilityRole="header"
        >
          {question.question}
        </Text>
        <Text style={[T.meta, { color: colors.textMuted }]}>
          {voted
            ? `${formatCount(question.totalVotes)} travellers voted · live`
            : 'Tap one to vote and see what everyone picked'}
        </Text>

        {voted ? (
          <QuestionResults question={question} onOpenTapes={onOpenTapes} />
        ) : (
          <Tiles options={question.options} onVote={onVote} />
        )}

        <Footer voted={voted} question={question} streak={streak} />
      </View>
    </View>
  );
}

function StreakPill({ count }) {
  const { colors } = useTheme();
  const t = colors.tint.amber;
  return (
    <View
      style={[styles.streak, { backgroundColor: t.bg }]}
      accessibilityLabel={`${count} day voting streak`}
    >
      <Flame size={13} color={t.fg} strokeWidth={2.4} />
      <Text style={[styles.streakText, { color: t.fg }]}>{count}-day streak</Text>
    </View>
  );
}

function Tiles({ options, onVote }) {
  const { colors } = useTheme();
  const f = colors.feature;
  return (
    <View style={styles.grid}>
      {options.map((o) => (
        <PressableScale
          key={o.id}
          onPress={() => onVote(o.id)}
          scaleTo={0.96}
          style={[styles.tile, { backgroundColor: f.placeholder }]}
          accessibilityRole="button"
          accessibilityLabel={`Vote ${o.name}, ${o.where}`}
        >
          {o.image ? (
            <Image
              source={o.image}
              style={StyleSheet.absoluteFill}
              contentFit="cover"
              transition={200}
            />
          ) : null}
          <GradientScrim
            stops={[
              [0.3, 'transparent'],
              [1, f.scrim],
            ]}
          />
          <View style={styles.tileText}>
            <Text style={[T.tileTitle, { color: f.text }]} numberOfLines={1}>
              {o.name}
            </Text>
            <Text style={[T.tileSub, { color: f.muted }]} numberOfLines={1}>
              {o.where}
            </Text>
          </View>
        </PressableScale>
      ))}
    </View>
  );
}

function Footer({ voted, question, streak }) {
  const { colors } = useTheme();
  let text;
  if (voted) {
    const top = Math.max(...question.options.map((o) => o.votes));
    const mineTop = question.options.find((o) => o.id === question.myVote)?.votes === top;
    text = `${mineTop ? 'You’re with the majority. ' : 'Bold pick. '}Next question in ${hoursToMidnight()}h`;
  } else if (streak?.count > 0) {
    text = `Vote today to make it ${streak.count + 1} days in a row`;
  } else {
    text = 'A new question every day';
  }
  return (
    <View style={[styles.foot, voted && { borderTopColor: colors.divider, ...styles.footLine }]}>
      {voted ? <Clock size={13} color={colors.textMuted} /> : null}
      <Text style={[T.tileSub, { color: colors.textMuted }, !voted && styles.center]}>{text}</Text>
    </View>
  );
}

function hoursToMidnight() {
  const now = new Date();
  const end = new Date(now);
  end.setHours(24, 0, 0, 0);
  return Math.max(1, Math.ceil((end - now) / 3600000));
}

const formatCount = (n) => (n >= 1000 ? `${n.toLocaleString('en-IN')}` : String(n));

const styles = StyleSheet.create({
  outer: { paddingHorizontal: PAD },
  card: {
    borderRadius: 24,
    padding: 16,
    shadowColor: '#1B1030',
    shadowOpacity: 0.08,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 6 },
    elevation: 3,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    minHeight: 24,
  },
  question: { fontSize: 24, lineHeight: 30, marginTop: 6 },
  streak: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    height: 24,
    borderRadius: 12,
  },
  streakText: { ...T.tileSub, ...FONTS.display },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: GAP - 2, marginTop: 14 },
  tile: {
    width: '48%',
    flexGrow: 1,
    height: 112,
    borderRadius: 16,
    overflow: 'hidden',
    justifyContent: 'flex-end',
  },
  tileText: { padding: 10 },
  foot: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 12,
  },
  footLine: {
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    justifyContent: 'flex-start',
  },
  center: { textAlign: 'center' },
});
