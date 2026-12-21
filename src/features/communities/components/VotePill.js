import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { ArrowBigUp, ArrowBigDown } from 'lucide-react-native';
import { useTheme } from '../../../hooks/useTheme';
import { SPACING, RADIUS, FONTS } from '../../../theme';
import { compact } from '../utils/format';

/**
 * Reddit-style up / down vote pill. `vote` is 1, -1 or 0.
 *
 * Arrows and score are plain black on a light background and white on a
 * dark one. Your vote shows as a filled arrow; an outline means not voted.
 */
export default function VotePill({ score, vote, onVote }) {
  const { colors, resolvedScheme } = useTheme();
  const fg = resolvedScheme === 'dark' ? '#FFFFFF' : '#000000';
  const up = vote === 1;
  const down = vote === -1;

  return (
    <View style={[styles.pill, { backgroundColor: colors.surfaceMuted }]}>
      <Pressable
        onPress={() => onVote(1)}
        hitSlop={6}
        accessibilityRole="button"
        accessibilityLabel={up ? 'Remove upvote' : 'Upvote'}
        accessibilityState={{ selected: up }}
      >
        <ArrowBigUp size={22} color={fg} fill={up ? fg : 'none'} />
      </Pressable>
      <Text style={[styles.score, { color: fg }]}>{compact(score)}</Text>
      <Pressable
        onPress={() => onVote(-1)}
        hitSlop={6}
        accessibilityRole="button"
        accessibilityLabel={down ? 'Remove downvote' : 'Downvote'}
        accessibilityState={{ selected: down }}
      >
        <ArrowBigDown size={22} color={fg} fill={down ? fg : 'none'} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    paddingHorizontal: SPACING.sm + 2,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
  },
  score: { ...FONTS.heading, fontSize: 14, lineHeight: 19, minWidth: 22, textAlign: 'center' },
});
