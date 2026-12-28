import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { MessageCircle, ChevronRight } from 'lucide-react-native';
import { useTheme } from '../../../hooks/useTheme';
import { getPostType } from '../../../data/communities';
import { SPACING, FONTS } from '../../../theme';
import { compact, timeAgo, expiresIn } from '../utils/format';

/**
 * The small plain-text pieces of a community post (feed card and post page).
 * Everything that used to be an outlined tag (type, Operator, Been there,
 * Pinned, Answered, trip proof) is a quiet line of text here.
 */

const BADGE_LABELS = { operator: 'Operator', 'been-there': 'Been there' };

/** "Pinned · varun · Operator · Question · 3h" */
export function PostMetaLine({ post }) {
  const { colors } = useTheme();
  const parts = [
    post.pinned ? 'Pinned' : null,
    post.handle,
    ...(post.authorBadges || []).map((b) => BADGE_LABELS[b]).filter(Boolean),
    getPostType(post.type).label,
    timeAgo(post.hoursAgo),
  ].filter(Boolean);
  return (
    <Text style={[styles.small, { color: colors.textMuted }]} numberOfLines={2}>
      {parts.join(' · ')}
    </Text>
  );
}

/**
 * A trip report's proof, or an older Conditions post's place and expiry.
 * "From a tape" opens the tape, so readers can judge for themselves.
 */
export function PostFacts({ post }) {
  const { colors } = useTheme();
  const navigation = useNavigation();
  const small = [styles.small, styles.fact, { color: colors.textMuted }];

  if (post.type === 'report' && post.proof) {
    const { proof } = post;
    if (proof.kind === 'booking') {
      return <Text style={small}>{`Verified trip: ${proof.label}`}</Text>;
    }
    return (
      <Pressable
        onPress={() => proof.reel && navigation.navigate('ReelViewer', { reelId: proof.reel })}
        style={styles.factBtn}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel={`Watch the tape from ${proof.label}`}
      >
        <Text style={[small, styles.factFlush]}>
          {`From a tape: ${proof.label} · `}
          <Text style={{ color: colors.ink }}>Watch</Text>
        </Text>
      </Pressable>
    );
  }
  if (post.type === 'conditions' && post.place) {
    const bits = [post.place, post.expiresAt ? expiresIn(post.expiresAt) : null];
    return <Text style={small}>{bits.filter(Boolean).join(' · ')}</Text>;
  }
  return null;
}

/** "Reply" / "1 reply" / "3 replies". */
export const repliesLabel = (n = 0) =>
  !n ? 'Reply' : n === 1 ? '1 reply' : `${compact(n)} replies`;

/**
 * Bottom of a post: replies (opens the reply page) with "Answered" beside it
 * on solved questions, and something on the right (View trip, Share…).
 */
export function PostFooter({ post, onReplies, right }) {
  const { colors } = useTheme();
  const answered = post.type === 'question' && post.acceptedComment;
  return (
    <View style={styles.footer}>
      <Pressable
        onPress={onReplies}
        style={({ pressed }) => [styles.footerBtn, pressed && styles.pressed]}
        accessibilityRole="button"
        accessibilityLabel={`${repliesLabel(post.commentCount)}. Open replies`}
      >
        <MessageCircle size={17} color={colors.textMuted} />
        <Text style={[styles.footerText, { color: colors.textMuted }]}>
          {repliesLabel(post.commentCount)}
          {answered ? ' · Answered' : ''}
        </Text>
      </Pressable>
      {right}
    </View>
  );
}

/** "View trip >" on a Join-my-trip card. */
export function ViewTripLink({ onPress }) {
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.footerBtn, pressed && styles.pressed]}
      accessibilityRole="button"
      accessibilityLabel="View trip"
    >
      <Text style={[styles.footerText, { color: colors.ink }]}>View trip</Text>
      <ChevronRight size={16} color={colors.ink} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  small: { ...FONTS.body, fontSize: 12, lineHeight: 16 },
  fact: { marginTop: SPACING.sm },
  factFlush: { marginTop: 0 },
  factBtn: { marginTop: SPACING.sm, alignSelf: 'flex-start', minHeight: 24 },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: SPACING.sm,
    marginBottom: -SPACING.sm, // the 44px touch area reaches into the padding
  },
  footerBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44 },
  footerText: { ...FONTS.semibold, fontSize: 14, lineHeight: 19, flexShrink: 1 },
  pressed: { opacity: 0.6 },
});
