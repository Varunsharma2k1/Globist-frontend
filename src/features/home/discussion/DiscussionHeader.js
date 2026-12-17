import React from 'react';
import { View, Text, Pressable, ScrollView, StyleSheet } from 'react-native';
import { useTheme } from '../../../hooks/useTheme';
import { TYPE } from '../../../theme/typography';
import { FONTS } from '../../../theme';
import { roundedPercents } from '../components/sections/VoteChip';
import { PAD, T, TITLE_SCALE } from '../components/sections/layout';

/**
 * Top of the discussion: the question, the live split (your pick in gold)
 * and a filter, "Everyone" or one place's voters.
 */
export default function DiscussionHeader({ question, total, pick, onPick }) {
  const { colors } = useTheme();
  const h = colors.home;
  const opts = question.options || [];
  const pcts = roundedPercents(opts.map((o) => o.votes / Math.max(1, question.totalVotes)));

  return (
    <View style={styles.wrap}>
      <Text
        style={[TYPE.section, styles.question, { color: colors.heading }]}
        maxFontSizeMultiplier={TITLE_SCALE}
        accessibilityRole="header"
      >
        {question.question}
      </Text>
      <Text style={[T.meta, styles.sub, { color: h.faint }]}>
        {`${question.totalVotes.toLocaleString('en-IN')} voted · ${total} comment${total === 1 ? '' : 's'}`}
      </Text>

      <View style={styles.results}>
        {opts.map((o, i) => {
          const mine = o.id === question.myVote;
          return (
            <View key={o.id} style={styles.resultRow}>
              <View style={styles.resultText}>
                <Text style={[T.tileTitle, styles.flex, { color: colors.text }]} numberOfLines={1}>
                  {o.name}
                  {mine ? <Text style={{ color: colors.accent }}>{'  · your pick'}</Text> : null}
                </Text>
                <Text style={[styles.pct, { color: mine ? colors.accent : h.pctIdle }]}>
                  {pcts[i]}%
                </Text>
              </View>
              <View style={[styles.track, { backgroundColor: h.quiet }]}>
                <View
                  style={[
                    styles.fill,
                    { width: `${pcts[i]}%`, backgroundColor: mine ? colors.accent : h.dot },
                  ]}
                />
              </View>
            </View>
          );
        })}
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filters}
      >
        {[{ id: null, name: 'Everyone' }, ...opts].map((o) => {
          const on = pick === o.id;
          return (
            <Pressable
              key={o.id || 'all'}
              onPress={() => onPick(o.id)}
              style={[
                styles.filter,
                {
                  backgroundColor: on ? colors.ink : h.chipBg,
                  borderColor: on ? colors.ink : h.chipBorder,
                },
              ]}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
              accessibilityLabel={o.id ? `Comments from ${o.name} voters` : 'All comments'}
            >
              <Text style={[T.button, { color: on ? colors.inkContrast : colors.text }]}>
                {o.id ? `${o.name} fans` : o.name}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingTop: 8, paddingBottom: 16 },
  question: { paddingHorizontal: PAD },
  sub: { paddingHorizontal: PAD, marginTop: 6 },
  results: { paddingHorizontal: PAD, marginTop: 18, gap: 12 },
  resultRow: { gap: 6 },
  resultText: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  flex: { flex: 1 },
  pct: { ...FONTS.display, fontSize: 14, lineHeight: 18 },
  track: { height: 6, borderRadius: 3, overflow: 'hidden' },
  fill: { height: 6, borderRadius: 3 },
  filters: { paddingHorizontal: PAD, gap: 8, marginTop: 22 },
  filter: {
    height: 36,
    paddingHorizontal: 14,
    borderRadius: 18,
    borderWidth: 1,
    justifyContent: 'center',
  },
});
