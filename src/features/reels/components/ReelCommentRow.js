import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { Heart } from 'lucide-react-native';
import { useTheme } from '../../../hooks/useTheme';
import { SPACING, FONTS } from '../../../theme';
import { formatCount, formatRelativeTime, initialsOf } from '../utils/reelFormat';

// Avatar backgrounds for commenters without a photo, picked by name so the
// same person always gets the same color.
const AVATAR_TONES = ['mountain', 'beach', 'desert', 'luxury', 'peach'];

function toneFor(name, colors) {
  const sum = [...(name || '')].reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  return colors.pastel[AVATAR_TONES[sum % AVATAR_TONES.length]];
}

/** Initials avatar used for commenters (and the composer's own avatar). */
export function CommentAvatar({ name, small }) {
  const { colors } = useTheme();
  const tone = toneFor(name, colors);
  return (
    <View style={[styles.avatar, small && styles.avatarSmall, { backgroundColor: tone.bg }]}>
      <Text style={[styles.avatarText, { color: tone.fg }]}>{initialsOf(name)}</Text>
    </View>
  );
}

/**
 * One comment (or reply), Instagram-style: avatar, author, time, text,
 * "Reply", and a heart with its count on the right.
 * Long-press to delete (own comment, or any on your tape).
 * While posting it says "Posting…"; if that failed, "Couldn't post · Tap to retry".
 */
export default function ReelCommentRow({
  comment,
  small,
  onOpenUser,
  onReply,
  onToggleLike,
  onDelete,
  onRetry,
}) {
  const { colors } = useTheme();
  const themed = getStyles(colors);
  const open = comment.user && onOpenUser ? () => onOpenUser(comment.user) : undefined;
  const sending = comment.status === 'sending';
  const failed = comment.status === 'failed';
  const saved = comment.status === 'sent';

  return (
    <Pressable
      onLongPress={comment.canDelete && !sending ? () => onDelete?.(comment) : undefined}
      onPress={failed ? () => onRetry?.(comment) : undefined}
      delayLongPress={350}
      style={[styles.row, sending && styles.dimmed]}
      accessibilityHint={comment.canDelete ? 'Long-press to delete' : undefined}
    >
      <Pressable onPress={open} disabled={!open} accessibilityLabel={`Open ${comment.author}`}>
        <CommentAvatar name={comment.author} small={small} />
      </Pressable>

      <View style={styles.body}>
        <View style={styles.meta}>
          <Pressable onPress={open} disabled={!open} style={styles.authorWrap} hitSlop={6}>
            <Text style={themed.author} numberOfLines={1}>
              {comment.author}
            </Text>
          </Pressable>
          <Text style={themed.time}>{formatRelativeTime(comment.createdAt)}</Text>
        </View>
        <Text style={themed.text}>{comment.text}</Text>

        {/* Under the text: status while posting, or the Reply button. */}
        {sending && <Text style={themed.status}>Posting…</Text>}
        {failed && (
          <Text style={[themed.status, { color: colors.error }]}>
            {comment.error || "Couldn't post"} · Tap to retry
          </Text>
        )}
        {saved && onReply && (
          <Pressable onPress={() => onReply(comment)} hitSlop={8} style={styles.replyBtn}>
            <Text style={themed.action}>Reply</Text>
          </Pressable>
        )}
      </View>

      {saved && (
        <Pressable
          onPress={() => onToggleLike?.(comment)}
          hitSlop={10}
          style={styles.like}
          accessibilityRole="button"
          accessibilityLabel={comment.liked ? 'Unlike comment' : 'Like comment'}
        >
          <Heart
            size={14}
            color={comment.liked ? colors.error : colors.textMuted}
            fill={comment.liked ? colors.error : 'transparent'}
          />
          {comment.likes > 0 && <Text style={themed.likeCount}>{formatCount(comment.likes)}</Text>}
        </Pressable>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    paddingVertical: SPACING.sm,
    gap: SPACING.sm + 2,
  },
  dimmed: { opacity: 0.6 },
  avatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarSmall: { width: 24, height: 24, borderRadius: 12 },
  avatarText: {
    ...FONTS.bold,
    fontSize: 12,
    lineHeight: 16,
  },
  body: {
    flex: 1,
  },
  authorWrap: { flexShrink: 1 },
  meta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    marginBottom: 2,
  },
  replyBtn: { alignSelf: 'flex-start', marginTop: 4 },
  like: { alignItems: 'center', paddingTop: 4, minWidth: 24 },
});

function getStyles(colors) {
  return StyleSheet.create({
    author: {
      ...FONTS.bold,
      fontSize: 12,
      lineHeight: 16,
      color: colors.ink,
      flexShrink: 1,
    },
    time: {
      ...FONTS.body,
      fontSize: 12,
      lineHeight: 16,
      color: colors.textMuted,
    },
    text: {
      ...FONTS.body,
      fontSize: 14,
      color: colors.text,
      lineHeight: 19,
    },
    status: {
      ...FONTS.body,
      fontSize: 12,
      lineHeight: 16,
      color: colors.textMuted,
      marginTop: 4,
    },
    action: {
      ...FONTS.semibold,
      fontSize: 12,
      lineHeight: 16,
      color: colors.textMuted,
    },
    likeCount: {
      ...FONTS.body,
      fontSize: 11,
      lineHeight: 14,
      color: colors.textMuted,
      marginTop: 2,
    },
  });
}
