import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { Reply, Copy, Trash2, EyeOff, Pencil, CheckCheck } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import BottomSheet, { useHeldValue } from '../../../components/BottomSheet';
import { useTheme } from '../../../hooks/useTheme';
import { FONTS, SPACING } from '../../../theme';
import { REACTIONS } from '../utils/reactions';
import { tapSelect } from '../../../utils/haptics';

/**
 * Long-press a message: react with one tap,
 * reply, copy, or delete. My current reaction is circled; tapping it again
 * takes it off.
 */
export default function MessageActionsSheet({
  message,
  mine,
  myEmoji,
  onClose,
  onReact,
  onReply,
  onDelete,
  onEdit,
  canEdit,
  seenBy, // group chats, my message: names of who has read it (null = not a group)
  adminDelete, // group admins: may delete anyone's message for everyone
}) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const visible = Boolean(message);
  // Keep showing the message's options while the sheet glides away.
  const m = useHeldValue(message) || {};
  const canReact = !m.deleted && !m.status;
  const canCopy = !m.deleted && Boolean(m.text);

  const row = (Icon, label, onPress, danger) => (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.surfaceMuted }]}
    >
      <Icon size={20} color={danger ? colors.error : colors.ink} />
      <Text style={[styles.rowText, { color: danger ? colors.error : colors.ink }]}>{label}</Text>
    </Pressable>
  );

  return (
    <BottomSheet visible={visible} onClose={onClose} dragBody>
      {canReact ? (
        <View style={styles.emojis}>
          {REACTIONS.map((e) => {
            const on = e === myEmoji;
            return (
              <View key={e}>
                <Pressable
                  onPress={() => {
                    tapSelect();
                    onReact(m, e);
                  }}
                  hitSlop={4}
                  accessibilityRole="button"
                  accessibilityState={{ selected: on }}
                  accessibilityLabel={on ? `Remove ${e}` : `React ${e}`}
                  style={({ pressed }) => [
                    styles.emojiBtn,
                    on && { backgroundColor: colors.surfaceMuted, borderColor: colors.ink },
                    pressed && styles.emojiPressed,
                  ]}
                >
                  <Text style={styles.emoji}>{e}</Text>
                </Pressable>
              </View>
            );
          })}
        </View>
      ) : null}
      <View style={[styles.list, { paddingBottom: insets.bottom + SPACING.sm }]}>
        {seenBy ? (
          <View style={[styles.seen, { borderBottomColor: colors.divider }]}>
            <CheckCheck size={18} color={seenBy.length ? colors.verified : colors.textMuted} />
            <Text style={[styles.seenText, { color: colors.textMuted }]} numberOfLines={2}>
              {seenBy.length ? `Seen by ${seenBy.join(', ')}` : 'Not seen yet'}
            </Text>
          </View>
        ) : null}
        {canReact ? row(Reply, 'Reply', () => onReply(m)) : null}
        {canEdit ? row(Pencil, 'Edit', () => onEdit(m)) : null}
        {canCopy
          ? row(Copy, 'Copy text', () => {
              Clipboard.setStringAsync(m.text).catch(() => {});
              onClose();
            })
          : null}
        {(mine || adminDelete) && !m.deleted && !m.status
          ? row(Trash2, 'Delete for everyone', () => onDelete(m, 'everyone'), true)
          : null}
        {!m.status
          ? row(EyeOff, 'Delete for me', () => onDelete(m, 'me'), !mine || m.deleted)
          : null}
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  emojis: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.md,
    paddingTop: SPACING.sm,
    paddingBottom: SPACING.md,
  },
  emojiBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  emojiPressed: { opacity: 0.7 },
  emoji: { fontSize: 28, lineHeight: 34 },
  list: {},
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    paddingHorizontal: SPACING.lg,
    height: 52,
  },
  rowText: { ...FONTS.semibold, fontSize: 15 },
  seen: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm + 2,
    marginBottom: SPACING.xs,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  seenText: { ...FONTS.body, fontSize: 13, lineHeight: 18, flex: 1 },
});
