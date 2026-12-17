import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import Avatar from '../../../components/Avatar';
import { useTheme } from '../../../hooks/useTheme';
import { FONTS } from '../../../theme';
import { formatRelativeTime } from '../../reels/utils/reelFormat';
import { PAD, T } from '../components/sections/layout';

/**
 * One comment: avatar, first name, their pick, time, text with @mentions
 * highlighted (tap one to open that profile), and "Reply". Long-press your
 * own to delete.
 */
export default function DiscussionComment({ comment, myPick, onDelete, onReply, onOpenUser }) {
  const { colors } = useTheme();
  const h = colors.home;
  const sending = comment.status === 'sending';
  const samePick = comment.pick && comment.pick.id === myPick;
  const openAuthor = comment.user ? () => onOpenUser(comment.user) : undefined;

  return (
    <Pressable
      onLongPress={comment.mine && !sending ? () => onDelete(comment) : undefined}
      delayLongPress={350}
      style={[styles.row, sending && styles.dim]}
      accessibilityHint={comment.mine ? 'Long-press to delete' : undefined}
    >
      <Pressable
        onPress={openAuthor}
        accessibilityLabel={`Open ${comment.user?.name || 'profile'}`}
      >
        <Avatar uri={comment.user?.avatar} size={36} />
      </Pressable>
      <View style={styles.body}>
        <View style={styles.meta}>
          <Text
            style={[T.tileTitle, { color: colors.text }]}
            numberOfLines={1}
            onPress={openAuthor}
          >
            {comment.user?.name || 'Traveller'}
          </Text>
          {comment.pick ? (
            <View
              style={[styles.pick, { backgroundColor: samePick ? colors.accentSoft : h.quiet }]}
            >
              <Text
                style={[T.tileSub, { color: samePick ? colors.accent : h.place }]}
                numberOfLines={1}
              >
                {comment.pick.name}
              </Text>
            </View>
          ) : null}
          <Text style={[T.tileSub, { color: h.faintest }]}>
            {sending ? 'Posting…' : formatRelativeTime(comment.createdAt)}
          </Text>
        </View>
        <Text style={[styles.text, { color: colors.text }]}>
          {withMentions(comment, colors.link, onOpenUser)}
        </Text>
        {!comment.mine && !sending && comment.user ? (
          <Pressable
            onPress={() => onReply(comment.user)}
            hitSlop={8}
            style={styles.reply}
            accessibilityRole="button"
            accessibilityLabel={`Reply to ${comment.user.name}`}
          >
            <Text style={[T.tileSub, styles.replyText, { color: h.faint }]}>Reply</Text>
          </Pressable>
        ) : null}
      </View>
    </Pressable>
  );
}

/** The text with each saved "@label" as a tappable, coloured span. */
function withMentions(comment, color, onOpenUser) {
  const tags = comment.mentions || [];
  if (!tags.length) return comment.text;
  const byLabel = new Map(tags.map((m) => [m.label.toLowerCase(), m]));
  const pattern = new RegExp(`(@(?:${tags.map((m) => escape(m.label)).join('|')}))`, 'gi');
  return comment.text.split(pattern).map((part, i) => {
    const m = part.startsWith('@') ? byLabel.get(part.slice(1).toLowerCase()) : null;
    if (!m) return part;
    return (
      <Text
        key={i}
        style={[styles.mention, { color }]}
        onPress={() => onOpenUser({ _id: m._id, name: m.label })}
        accessibilityRole="link"
      >
        {part}
      </Text>
    );
  });
}

const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 12, paddingHorizontal: PAD, paddingVertical: 12 },
  dim: { opacity: 0.55 },
  body: { flex: 1, gap: 4 },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  pick: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 10, maxWidth: 160 },
  text: { ...FONTS.body, fontSize: 15, lineHeight: 21 },
  mention: { ...FONTS.semibold },
  reply: { alignSelf: 'flex-start', paddingTop: 2 },
  replyText: { ...FONTS.semibold },
});
