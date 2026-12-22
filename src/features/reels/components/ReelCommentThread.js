import React from 'react';
import { View, Text, Pressable, ActivityIndicator, StyleSheet } from 'react-native';
import { useTheme } from '../../../hooks/useTheme';
import { FONTS } from '../../../theme';
import ReelCommentRow from './ReelCommentRow';

/**
 * A top-level comment and its replies, Instagram-style:
 *
 *   Riya   Best sunset spot?                     ♡ 3
 *          Reply
 *       ─── View 4 replies
 *
 * Replies are indented, oldest first. "View N more replies" loads the next
 * batch; "Hide replies" folds them away.
 *
 * `actions` = the handlers from useReelComments (reply, like, delete, retry,
 * show/hide replies) plus onOpenUser.
 */
export default function ReelCommentThread({ comment, actions }) {
  const { colors } = useTheme();
  const rowProps = {
    onOpenUser: actions.onOpenUser,
    onReply: actions.startReply,
    onToggleLike: actions.toggleCommentLike,
    onDelete: actions.deleteComment,
    onRetry: actions.retryComment,
  };

  const loaded = comment.replies.filter((r) => r.status === 'sent').length;
  const notLoaded = Math.max(0, comment.replyCount - loaded);
  const showToggle = comment.replyCount > 0 || comment.replies.length > 0;

  let toggleLabel = null;
  if (comment.repliesShown && notLoaded > 0)
    toggleLabel = `View ${notLoaded} more ${notLoaded === 1 ? 'reply' : 'replies'}`;
  else if (comment.repliesShown) toggleLabel = 'Hide replies';
  else toggleLabel = `View ${comment.replyCount} ${comment.replyCount === 1 ? 'reply' : 'replies'}`;

  const onToggle = () => {
    if (comment.repliesShown && notLoaded === 0) actions.hideReplies(comment);
    else actions.showReplies(comment);
  };

  return (
    <View>
      <ReelCommentRow comment={comment} {...rowProps} />

      {comment.repliesShown && comment.replies.length > 0 && (
        <View style={styles.replies}>
          {comment.replies.map((reply) => (
            <ReelCommentRow key={reply.key} comment={reply} small {...rowProps} />
          ))}
        </View>
      )}

      {showToggle && comment.status === 'sent' && (
        <Pressable
          onPress={onToggle}
          hitSlop={6}
          style={styles.toggle}
          disabled={comment.repliesLoading}
        >
          <View style={[styles.line, { backgroundColor: colors.divider }]} />
          {comment.repliesLoading ? (
            <ActivityIndicator size="small" color={colors.textMuted} />
          ) : (
            <Text style={[styles.toggleText, { color: colors.textMuted }]}>{toggleLabel}</Text>
          )}
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  replies: { paddingLeft: 42 }, // lines replies up under the parent's text
  toggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingLeft: 42,
    paddingBottom: 6,
  },
  line: { width: 24, height: StyleSheet.hairlineWidth * 2 },
  toggleText: { ...FONTS.semibold, fontSize: 12, lineHeight: 16 },
});
