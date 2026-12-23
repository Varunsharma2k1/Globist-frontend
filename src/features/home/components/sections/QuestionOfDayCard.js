import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { useTheme } from '../../../../hooks/useTheme';
import { FONTS } from '../../../../theme';
import Skeleton from '../../../../components/Skeleton';
import SectionTitle from './SectionTitle';
import VoteChip, { roundedPercents } from './VoteChip';
import { PAD, GAP, T, TITLE_SCALE } from './layout';

const CHIP_GAP = 10;

/**
 * Question of the day, minimal: title + streak, the question, one pill per
 * place. Tap to vote; the % fades in and your pick turns gold. After voting
 * a pill (or the link below) opens the discussion: what travellers say
 * about today's question. Hidden when there's no question today.
 */
export default function QuestionOfDayCard({
  question,
  streak,
  loading,
  failed,
  onVote,
  onOpenDiscussion,
  inset = PAD, // side padding: Home's PAD; 0 inside a screen that pads itself (Explore)
  compact = false, // Explore: small label, smaller question and pills
}) {
  const { colors } = useTheme();
  const h = colors.home;
  if (loading && !question) return <QuestionSkeleton inset={inset} compact={compact} />;
  const pad = { paddingHorizontal: inset };
  if (!question?.options?.length) return null;

  const voted = Boolean(question.myVote);
  const opts = question.options;
  const pcts = roundedPercents(opts.map((o) => o.votes / Math.max(1, question.totalVotes)));
  const n = streak?.count || 0;
  const canDiscuss = question.source === 'server'; // the offline set has no thread
  const comments = question.commentCount || 0;
  const hint = failed
    ? 'Couldn’t save your vote. Try again'
    : voted
      ? question.totalVotes > 0
        ? `${question.totalVotes.toLocaleString('en-IN')} voted`
        : 'Thanks for voting'
      : 'Tap one to vote';
  const open = () => onOpenDiscussion(question);

  return (
    <View>
      {compact ? (
        <View style={[styles.eyebrowRow, pad]}>
          <Text
            style={[styles.eyebrow, { color: h.faint }]}
            accessibilityRole="header"
            maxFontSizeMultiplier={TITLE_SCALE}
          >
            QUESTION OF THE DAY
          </Text>
          {n > 0 ? (
            <Text
              style={[T.tileSub, { color: h.faint }]}
              accessibilityLabel={`${n} day voting streak`}
              maxFontSizeMultiplier={TITLE_SCALE}
            >
              {`🔥 ${n} day${n === 1 ? '' : 's'}`}
            </Text>
          ) : null}
        </View>
      ) : (
        <SectionTitle
          title="Question of the day"
          meta={n > 0 ? `🔥 ${n} day${n === 1 ? '' : 's'}` : null}
          metaLabel={n > 0 ? `${n} day voting streak` : undefined}
          style={[styles.title, pad]}
        />
      )}
      <Text
        style={[T.eventTitle, compact && styles.questionSm, pad, { color: h.question }]}
        numberOfLines={2}
        maxFontSizeMultiplier={TITLE_SCALE}
      >
        {question.question}
      </Text>
      <View style={[styles.chips, compact && styles.chipsSm, pad]}>
        {opts.map((o, i) => (
          <VoteChip
            key={o.id}
            option={o}
            voted={voted}
            mine={o.id === question.myVote}
            pct={pcts[i]}
            onPress={() => (!voted ? onVote(o.id) : canDiscuss ? open() : undefined)}
            style={opts.length > 2 ? styles.half : styles.fill}
            compact={compact}
          />
        ))}
      </View>
      <View style={[styles.hintRow, compact && styles.hintRowSm, pad]}>
        <Text
          style={[T.tileSub, { color: failed ? colors.textMuted : h.faintest }]}
          maxFontSizeMultiplier={TITLE_SCALE}
          accessibilityLiveRegion="polite"
        >
          {hint}
        </Text>
        {canDiscuss && !failed ? (
          <>
            <Text style={[T.tileSub, { color: h.faintest }]}>·</Text>
            <Pressable
              onPress={open}
              hitSlop={12}
              accessibilityRole="button"
              accessibilityLabel={`Open the discussion, ${comments} comments`}
            >
              <Text
                style={[T.tileSub, styles.link, { color: colors.text }]}
                maxFontSizeMultiplier={TITLE_SCALE}
              >
                {comments
                  ? `💬 ${comments} comment${comments === 1 ? '' : 's'}`
                  : '💬 Join the discussion'}
              </Text>
            </Pressable>
          </>
        ) : null}
      </View>
    </View>
  );
}

/** Same shapes as the loaded section, so nothing jumps. */
function QuestionSkeleton({ inset, compact }) {
  const chipH = compact ? 46 : 54;
  return (
    <View style={{ paddingHorizontal: inset }}>
      <Skeleton width={compact ? 140 : 230} height={compact ? 12 : 30} />
      <Skeleton width="80%" height={compact ? 15 : 18} style={styles.skLine} />
      <View style={[styles.chips, compact && styles.chipsSm]}>
        <Skeleton width="48%" height={chipH} radius={chipH / 2} />
        <Skeleton width="48%" height={chipH} radius={chipH / 2} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  title: { marginBottom: 6 },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: CHIP_GAP,
    marginTop: 16,
  },
  fill: { flex: 1 },
  eyebrowRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  eyebrow: { ...FONTS.display, fontSize: 12, lineHeight: 16, letterSpacing: 1.2 },
  questionSm: { fontSize: 15, lineHeight: 20 },
  chipsSm: { marginTop: 12, gap: 9 },
  hintRowSm: { marginTop: 10 },
  half: { flexBasis: '45%', flexGrow: 1 },
  hintRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: GAP,
  },
  link: { ...FONTS.semibold },
  skLine: { marginTop: 10 },
});
