import React, { useState } from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { Heart, MoreHorizontal, CircleCheck } from 'lucide-react-native';
import ReportDeleteSheet from './ReportDeleteSheet';
import AuthorBadges from './AuthorBadges';
import { useModActions } from '../useModActions';
import { useCommunityActions } from '../../../hooks/useCommunities';
import { useTheme } from '../../../hooks/useTheme';
import { SPACING, RADIUS, FONTS } from '../../../theme';
import { timeAgo } from '../utils/format';
import Avatar from '../../../components/Avatar';

/**
 * One comment in a post's thread. The "…" button opens Delete (your
 * comment) or Report (someone else's). `postId`: the post it belongs to.
 *
 * Questions: `isBest` marks the asker's chosen best answer. `canPickBest`
 * (the asker, on someone else's comment) shows "Mark as best answer".
 */
export default function CommentRow({ comment, postId, communityId, isBest, canPickBest }) {
  const { colors } = useTheme();
  const { deleteComment, reportComment, acceptAnswer } = useCommunityActions();
  const { forComment } = useModActions(communityId); // Remove / Ban, for moderators
  const [menuOpen, setMenuOpen] = useState(false);
  const styles = getStyles(colors);
  const underReview = comment.status === 'hidden'; // only its author ever gets it like this

  return (
    <View style={styles.row}>
      <Avatar uri={comment.avatar} size={28} />
      <View style={styles.main}>
        <View style={styles.metaRow}>
          <Text style={styles.meta} numberOfLines={1}>
            <Text style={styles.metaStrong}>u/{comment.handle}</Text> · {timeAgo(comment.hoursAgo)}
            {comment.isMine ? ' · you' : ''}
          </Text>
          <AuthorBadges badges={comment.authorBadges} />
          <View style={styles.spacer} />
          <Pressable
            onPress={() => setMenuOpen(true)}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel={comment.isMine ? 'Comment options' : 'Report comment'}
          >
            <MoreHorizontal size={16} color={colors.textMuted} />
          </Pressable>
        </View>
        {underReview ? (
          <View style={[styles.review, { backgroundColor: colors.tint.amber.bg }]}>
            <Text style={[styles.reviewText, { color: colors.tint.amber.fg }]}>
              Under review · hidden from others
            </Text>
          </View>
        ) : null}
        {isBest ? (
          <View style={[styles.best, { borderColor: colors.ink }]}>
            <CircleCheck size={13} color={colors.ink} />
            <Text style={[styles.bestText, { color: colors.ink }]}>Best answer</Text>
          </View>
        ) : null}
        <Text style={styles.text}>{comment.text}</Text>
        {canPickBest ? (
          <Pressable
            onPress={() => acceptAnswer(postId, isBest ? null : comment.id)}
            hitSlop={8}
            accessibilityRole="button"
          >
            <Text style={styles.pick}>{isBest ? 'Remove best answer' : 'Mark as best answer'}</Text>
          </Pressable>
        ) : null}
        {comment.likes > 0 ? (
          <View style={styles.likes}>
            <Heart size={12} color={colors.textMuted} />
            <Text style={styles.likesText}>{comment.likes}</Text>
          </View>
        ) : null}
      </View>

      <ReportDeleteSheet
        visible={menuOpen}
        kind="comment"
        isMine={comment.isMine}
        modActions={forComment(comment, postId)}
        onClose={() => setMenuOpen(false)}
        onDelete={() => deleteComment(postId, comment.id)}
        onReport={(reason) => reportComment(comment.id, reason)}
      />
    </View>
  );
}

function getStyles(colors) {
  return StyleSheet.create({
    row: { flexDirection: 'row', gap: SPACING.md - 2, paddingVertical: SPACING.md },
    main: { flex: 1 },
    metaRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
    best: {
      alignSelf: 'flex-start',
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      paddingHorizontal: SPACING.sm,
      paddingVertical: 1,
      borderRadius: RADIUS.pill,
      borderWidth: 1, // outline only, like the other badges
      marginTop: 4,
    },
    bestText: { ...FONTS.semibold, fontSize: 11, lineHeight: 15 },
    pick: { ...FONTS.semibold, fontSize: 12, lineHeight: 16, color: colors.link, marginTop: 6 },
    meta: { flexShrink: 1, ...FONTS.body, fontSize: 12, lineHeight: 16, color: colors.textMuted },
    spacer: { flex: 1 },
    review: {
      alignSelf: 'flex-start',
      paddingHorizontal: SPACING.sm,
      paddingVertical: 2,
      borderRadius: RADIUS.sm,
      marginTop: 4,
    },
    reviewText: { ...FONTS.semibold, fontSize: 11, lineHeight: 15 },
    metaStrong: { ...FONTS.semibold, color: colors.text },
    text: {
      ...FONTS.body,
      fontSize: 14,
      lineHeight: 22,
      color: colors.text,
      marginTop: 4,
    },
    likes: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 6 },
    likesText: { ...FONTS.semibold, fontSize: 12, lineHeight: 16, color: colors.textMuted },
  });
}
