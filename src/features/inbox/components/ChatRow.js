import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import {
  BadgeCheck,
  Clapperboard,
  Briefcase,
  BedDouble,
  Image as ImageIcon,
} from 'lucide-react-native';
import { useTheme } from '../../../hooks/useTheme';
import { FONTS, SPACING } from '../../../theme';
import { relativeTime } from '../../chat/utils/format';
import ChatAvatar from './ChatAvatar';

const AVATAR = 52;
const LINE_DARK = 'rgba(235, 235, 245, 0.18)';
const LINE_LIGHT = 'rgba(0, 0, 0, 0.12)';

// The server's previews for shared cards (chat.service SHARED_LABEL) → an icon.
const SHARED = {
  'Shared a tape': { Icon: Clapperboard, text: 'Tape' },
  'Shared a trip': { Icon: Briefcase, text: 'Trip' },
  'Shared a stay': { Icon: BedDouble, text: 'Stay' },
  '📷 Photo': { Icon: ImageIcon, text: 'Photo' },
};

/** One inbox row for a conversation from ChatContext: flat, airy, gold when unread. */
export default function ChatRow({ chat, myId, typing, online, divider, onPress, onPressIn }) {
  const { colors } = useTheme();
  const name = chat.other?.name || 'Traveler';
  const last = chat.lastMessage;
  const mine = last && String(last.sender) === String(myId);
  const unread = chat.unread > 0;
  const shared = last && SHARED[last.text];
  const time = relativeTime(last?.createdAt || chat.updatedAt);

  const previewColor = typing ? colors.plans.typing : unread ? colors.text : colors.textMuted;
  let preview;
  if (typing) preview = <Text style={[styles.preview, { color: previewColor }]}>typing…</Text>;
  else if (!last)
    preview = <Text style={[styles.preview, { color: previewColor }]}>Say hi 👋</Text>;
  else
    preview = (
      <View style={styles.previewRow}>
        {mine ? <Text style={[styles.preview, { color: colors.textMuted }]}>You: </Text> : null}
        {shared ? <shared.Icon size={14} color={previewColor} style={styles.previewIcon} /> : null}
        <Text
          style={[styles.preview, styles.flex, { color: previewColor }, unread && styles.bold]}
          numberOfLines={1}
        >
          {shared ? shared.text : last.text}
        </Text>
      </View>
    );

  return (
    <Pressable
      onPressIn={onPressIn}
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.surfaceMuted }]}
      accessibilityRole="button"
      accessibilityLabel={`Chat with ${name}${unread ? `, ${chat.unread} unread` : ''}`}
    >
      <View>
        <ChatAvatar
          uri={chat.other?.avatar}
          name={name}
          seed={chat.other?._id || chat._id}
          size={AVATAR}
        />
        {online ? (
          <View
            style={[
              styles.online,
              { backgroundColor: colors.success, borderColor: colors.background },
            ]}
          />
        ) : null}
      </View>

      <View style={styles.body}>
        <View style={styles.topLine}>
          <View style={styles.nameWrap}>
            <Text
              style={[styles.name, { color: colors.heading }, unread && styles.nameUnread]}
              numberOfLines={1}
            >
              {name}
            </Text>
            {chat.other?.isVerified ? <BadgeCheck size={15} color={colors.verified} /> : null}
          </View>
          <Text style={[styles.time, { color: unread ? colors.accent : colors.textMuted }]}>
            {time}
          </Text>
        </View>
        <View style={styles.bottomLine}>
          <View style={styles.flex}>{preview}</View>
          {unread ? (
            <View style={[styles.badge, { backgroundColor: colors.accent }]}>
              <Text style={[styles.badgeText, { color: colors.inkContrast }]}>
                {chat.unread > 99 ? '99+' : chat.unread}
              </Text>
            </View>
          ) : null}
        </View>
      </View>
      {divider ? (
        <View
          pointerEvents="none"
          style={[
            styles.divider,
            { backgroundColor: colors.mode === 'dark' ? LINE_DARK : LINE_LIGHT },
          ]}
        />
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  // Full-width line under the row, edge to edge (the list pads rows by SPACING.sm).
  divider: {
    position: 'absolute',
    bottom: 0,
    left: -SPACING.sm,
    right: -SPACING.sm,
    height: StyleSheet.hairlineWidth * 2,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md - 2,
    paddingHorizontal: SPACING.sm + 2,
    paddingVertical: SPACING.sm + 2,
    borderRadius: 20,
  },
  online: {
    position: 'absolute',
    right: 1,
    bottom: 1,
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 2.5,
  },
  body: { flex: 1, gap: 3 },
  topLine: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
  nameWrap: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 5 },
  name: { ...FONTS.semibold, fontSize: 16, lineHeight: 21, flexShrink: 1 },
  nameUnread: { ...FONTS.heavy },
  time: { ...FONTS.body, fontSize: 12, lineHeight: 16 },
  bottomLine: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
  previewRow: { flexDirection: 'row', alignItems: 'center' },
  previewIcon: { marginRight: 5 },
  preview: { ...FONTS.body, fontSize: 14, lineHeight: 19 },
  bold: { ...FONTS.semibold },
  flex: { flex: 1 },
  badge: {
    minWidth: 20,
    height: 20,
    paddingHorizontal: 6,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { ...FONTS.bold, fontSize: 11, lineHeight: 14 },
});
