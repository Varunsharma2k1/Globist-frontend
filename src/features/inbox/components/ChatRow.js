import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { BadgeCheck } from 'lucide-react-native';
import { useTheme } from '../../../hooks/useTheme';
import { FONTS } from '../../../theme';
import { getSharedInboxRowStyles } from './sharedInboxRowStyles';
import { relativeTime } from '../../chat/utils/format';
import Avatar from '../../../components/Avatar';

/** One inbox row for a conversation from ChatContext. */
export default function ChatRow({ chat, myId, typing, online, onPress, onPressIn }) {
  const { colors } = useTheme();
  const sharedStyles = getSharedInboxRowStyles(colors);
  const styles = getStyles(colors);
  const name = chat.other?.name || 'Traveler';
  const last = chat.lastMessage;
  const mine = last && String(last.sender) === String(myId);
  const preview = typing
    ? 'typing…'
    : last
      ? `${mine ? 'You: ' : ''}${last.text}`
      : 'No messages yet';

  return (
    <TouchableOpacity
      style={sharedStyles.row}
      activeOpacity={0.7}
      onPressIn={onPressIn}
      onPress={onPress}
    >
      <View>
        <Avatar uri={chat.other?.avatar} size={38} />
        {online && <View style={[styles.onlineDot, { borderColor: colors.surface }]} />}
      </View>
      <View style={{ flex: 1 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <Text style={sharedStyles.chatName} numberOfLines={1}>
            {name}
          </Text>
          {chat.other?.isVerified && <BadgeCheck size={13} color={colors.verified} />}
        </View>
        <Text
          style={[sharedStyles.rowText, chat.unread > 0 && { ...FONTS.semibold }]}
          numberOfLines={1}
        >
          {preview}
        </Text>
      </View>
      <View style={{ alignItems: 'flex-end', gap: 6 }}>
        <Text style={sharedStyles.rowTime}>{relativeTime(last?.createdAt || chat.updatedAt)}</Text>
        {chat.unread > 0 && (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{chat.unread > 99 ? '99+' : chat.unread}</Text>
          </View>
        )}
      </View>
    </TouchableOpacity>
  );
}

function getStyles(colors) {
  return StyleSheet.create({
    onlineDot: {
      position: 'absolute',
      right: 0,
      bottom: 0,
      width: 11,
      height: 11,
      borderRadius: 6,
      borderWidth: 2,
      backgroundColor: colors.success,
    },
    badge: {
      minWidth: 18,
      height: 18,
      paddingHorizontal: 5,
      borderRadius: 9,
      backgroundColor: colors.ink,
      alignItems: 'center',
      justifyContent: 'center',
    },
    badgeText: { ...FONTS.bold, fontSize: 12, lineHeight: 16, color: colors.inkContrast },
  });
}
