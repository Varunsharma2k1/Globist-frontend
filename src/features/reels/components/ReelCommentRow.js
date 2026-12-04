import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { useTheme } from '../../../hooks/useTheme';
import { SPACING, FONTS } from '../../../theme';
import { formatRelativeTime, initialsOf } from '../utils/reelFormat';

// Avatar backgrounds for commenters without a photo, picked by name so the
// same person always gets the same color.
const AVATAR_TONES = ['mountain', 'beach', 'desert', 'luxury', 'peach'];

function toneFor(name, colors) {
  const sum = [...(name || '')].reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  return colors.pastel[AVATAR_TONES[sum % AVATAR_TONES.length]];
}

/** Initials avatar used for commenters (and the composer's own avatar). */
export function CommentAvatar({ name }) {
  const { colors } = useTheme();
  const tone = toneFor(name, colors);
  return (
    <View style={[styles.avatar, { backgroundColor: tone.bg }]}>
      <Text style={[styles.avatarText, { color: tone.fg }]}>{initialsOf(name)}</Text>
    </View>
  );
}

/** One comment: avatar, author, relative time, and text. Tap the author for their profile. */
export default function ReelCommentRow({ comment, onOpenUser }) {
  const { colors } = useTheme();
  const themed = getStyles(colors);
  const open = comment.user && onOpenUser ? () => onOpenUser(comment.user) : undefined;

  return (
    <View style={styles.row}>
      <Pressable onPress={open} disabled={!open} accessibilityLabel={`Open ${comment.author}`}>
        <CommentAvatar name={comment.author} />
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
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    paddingVertical: SPACING.sm,
    gap: SPACING.sm + 2,
  },
  avatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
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
  });
}
