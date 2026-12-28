import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { MessageCircle, ChevronRight } from 'lucide-react-native';
import Avatar from '../../../../components/Avatar';
import { useTheme } from '../../../../hooks/useTheme';
import { useChat } from '../../../../hooks/useChat';
import { FONTS, SPACING, RADIUS } from '../../../../theme';
import { TypingDots } from '../../../home/components/sections/motion';
import { clockTime } from '../../../chat/utils/format';

/**
 * The group chat, live, right on the plan: the latest message with its
 * sender's face, an unread badge, and bouncing dots while someone types.
 * Tap to open the chat.
 */
export default function PlanChatCard({ plan, onOpen }) {
  const { colors } = useTheme();
  const { conversations, typing, userId } = useChat();
  const convId = String(plan.conversation || '');
  const conv = conversations.find((c) => String(c._id) === convId);
  const last = conv?.lastMessage;
  const unread = conv?.unread || 0;
  const typer = typing[convId];
  const sender = last && plan.members.find((m) => String(m._id) === String(last.sender));
  const senderName = sender
    ? String(sender._id) === String(userId)
      ? 'You'
      : sender.name?.split(' ')[0]
    : null;

  let line = 'No messages yet';
  if (last?.text) line = senderName ? `${senderName}: ${last.text}` : last.text;

  return (
    <Pressable
      onPress={onOpen}
      accessibilityRole="button"
      accessibilityLabel={`Group chat. ${typer ? 'Someone is typing. ' : ''}${unread ? `${unread} unread. ` : ''}${line}`}
      style={({ pressed }) => [
        styles.card,
        { backgroundColor: colors.surfaceMuted },
        pressed && styles.pressed,
      ]}
    >
      <View style={[styles.icon, { backgroundColor: colors.ink }]}>
        {sender ? (
          <Avatar uri={sender.avatar} size={40} />
        ) : (
          <MessageCircle size={20} color={colors.inkContrast} />
        )}
      </View>
      <View style={styles.body}>
        <View style={styles.top}>
          <Text style={[styles.title, { color: colors.ink }]}>Group chat</Text>
          {last?.createdAt && !typer ? (
            <Text style={[styles.time, { color: colors.textMuted }]}>
              {clockTime(last.createdAt)}
            </Text>
          ) : null}
        </View>
        {typer ? (
          <View style={styles.typing}>
            <Text style={[styles.line, { color: colors.plans.pillText }]}>
              {typeof typer === 'string' ? `${typer} is typing` : 'Someone is typing'}
            </Text>
            <TypingDots color={colors.plans.pillText} />
          </View>
        ) : (
          <Text
            style={[
              styles.line,
              { color: unread ? colors.ink : colors.textMuted },
              unread && styles.bold,
            ]}
            numberOfLines={1}
          >
            {line}
          </Text>
        )}
      </View>
      {unread ? (
        <View style={[styles.badge, { backgroundColor: colors.plans.unreadBg }]}>
          <Text style={[styles.badgeText, { color: colors.plans.unreadText }]}>
            {unread > 99 ? '99+' : unread}
          </Text>
        </View>
      ) : (
        <ChevronRight size={18} color={colors.textMuted} />
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm + 4,
    padding: SPACING.sm + 4,
    borderRadius: RADIUS.md,
    marginTop: SPACING.sm + 2,
  },
  pressed: { opacity: 0.8, transform: [{ scale: 0.99 }] },
  icon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  body: { flex: 1 },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { ...FONTS.semibold, fontSize: 15, lineHeight: 20 },
  time: { ...FONTS.body, fontSize: 12 },
  line: { ...FONTS.body, fontSize: 13, lineHeight: 18 },
  bold: { ...FONTS.semibold },
  typing: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  badge: {
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    paddingHorizontal: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { ...FONTS.semibold, fontSize: 12 },
});
