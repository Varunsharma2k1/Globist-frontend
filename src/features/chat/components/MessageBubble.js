import React, { useRef } from 'react';
import { View, Text, TouchableOpacity, Pressable, StyleSheet } from 'react-native';
import Animated, { Easing, withTiming } from 'react-native-reanimated';
import { Check, CheckCheck, Clock3, Ban } from 'lucide-react-native';
import { useTheme } from '../../../hooks/useTheme';
import { clockTime, dayLabel } from '../utils/format';
import { isBigEmoji } from '../utils/reactions';
import SharedReelCard from './SharedReelCard';
import SharedListingCard from './SharedListingCard';
import ChatPhoto from './ChatPhoto';
import ReactionPills from './ReactionPills';
import ReplyQuote from './ReplyQuote';
import SwipeToReply from './SwipeToReply';
import LinkText from './LinkText';
import Avatar from '../../../components/Avatar';

const DOUBLE_TAP_MS = 280;

// A new message eases in: a short fade and a few pixels of rise.
function popIn() {
  'worklet';
  return {
    initialValues: { opacity: 0, transform: [{ translateY: -6 }] },
    animations: {
      opacity: withTiming(1, { duration: 200 }),
      transform: [
        { translateY: withTiming(0, { duration: 200, easing: Easing.out(Easing.cubic) }) },
      ],
    },
  };
}

/**
 * A message bubble plus its day divider and status line. On my messages:
 * 🕓 sending · ✓ sent · blue ✓✓ seen by the other person (1:1 chats; a group
 * shows ✓ once sent). A message deleted for everyone shows a placeholder.
 *
 * Kinds: text, reel (a shared tape), trip / stay (a shared listing card),
 * image (a photo). A shared item's note shows as a normal bubble under it.
 *
 * Playful bits:
 *  - long-press → `onLongPress(message)` (react, reply, copy, delete)
 *  - double-tap a text bubble → `onDoubleTap(message)` (❤️)
 *  - pull it right → `onReply(message)`
 *  - a reply shows the message it answers on top; tap that to jump to it
 *  - reactions sit under the bubble as pills
 *  - one to three emoji alone are drawn big, without a bubble
 *
 * `senderName` / `senderColor`: group chats only, above the first of a run
 * from one person. `avatar`: group chats, their messages: { uri } on the
 * last of a run (its face), null for the others (a gap, so bubbles line up).
 * `unreadMark`: an "Unread messages" line above the first one I haven't read.
 */
function Bubble({
  message,
  older,
  mine,
  read,
  userId,
  onRetry,
  onLongPress,
  onDoubleTap,
  onReply,
  onReact,
  onOpenQuote,
  quoteWho,
  onOpenReel,
  onOpenListing,
  onOpenPhoto,
  styles,
  senderName,
  senderColor,
  avatar,
  onPressSender,
  unreadMark,
  animateIn,
  highlighted,
}) {
  const { colors } = useTheme();
  const showDay = !older || dayLabel(older.createdAt) !== dayLabel(message.createdAt);
  const failed = message.status === 'failed';
  const isReel = message.kind === 'reel';
  const isListing = message.kind === 'trip' || message.kind === 'stay';
  const isPhoto = message.kind === 'image';
  const deleted = Boolean(message.deleted);
  const isShared = !deleted && (isReel || isListing || isPhoto);
  const sending = message.status === 'sending';
  const saved = !message.status;
  const lastTap = useRef(0);
  let meta = clockTime(message.createdAt);
  if (message.editedAt && !deleted) meta = `edited · ${meta}`;
  if (sending) meta = 'Sending…';
  if (failed) meta = 'Not sent · tap to retry';
  // Nothing to do on a bubble that isn't saved yet.
  const longPress = saved ? () => onLongPress?.(message) : undefined;
  let tick = null;
  if (mine && !failed && !deleted) {
    if (sending) tick = <Clock3 size={12} color={colors.textMuted} />;
    else if (read)
      tick = <CheckCheck size={14} color={colors.verified} accessibilityLabel="Seen" />;
    else tick = <Check size={14} color={colors.textMuted} accessibilityLabel="Sent" />;
  }

  const rowStyle = [styles.bubbleRow, mine ? styles.rowMine : styles.rowTheirs];
  const showText = !deleted && (!isShared || message.text);
  const big = showText && !isShared && !message.reply && isBigEmoji(message.text);
  const quote =
    !deleted && message.reply ? (
      <ReplyQuote
        reply={message.reply}
        who={quoteWho?.(message.reply.sender) || 'Message'}
        onPress={onOpenQuote ? () => onOpenQuote(message.reply.message) : undefined}
      />
    ) : null;

  const onTextPress = () => {
    if (failed) return onRetry(message);
    if (!saved || !onDoubleTap) return undefined;
    const now = Date.now();
    if (now - lastTap.current < DOUBLE_TAP_MS) {
      lastTap.current = 0;
      onDoubleTap(message);
    } else lastTap.current = now;
    return undefined;
  };

  return (
    <Animated.View entering={animateIn ? popIn : undefined}>
      {showDay && <Text style={styles.day}>{dayLabel(message.createdAt)}</Text>}
      {unreadMark ? (
        <View style={[local.unread, { backgroundColor: colors.plans.pillBg }]}>
          <Text style={[local.unreadText, { color: colors.plans.pillText }]}>Unread messages</Text>
        </View>
      ) : null}
      {senderName ? (
        <Text
          style={[
            styles.meta,
            styles.sender,
            senderColor ? { color: senderColor } : null,
            avatar !== undefined && local.indent,
          ]}
          onPress={onPressSender ? () => onPressSender(message.sender) : undefined}
          suppressHighlighting
        >
          {senderName}
        </Text>
      ) : null}

      <SwipeToReply
        enabled={saved && !deleted && Boolean(onReply)}
        onReply={() => onReply(message)}
      >
        <View style={avatar !== undefined ? local.withFace : null}>
          {avatar !== undefined ? (
            <Pressable
              style={local.face}
              disabled={!avatar || !onPressSender}
              onPress={() => onPressSender(message.sender)}
              hitSlop={6}
              accessibilityRole="button"
              accessibilityLabel="Member options"
            >
              {avatar ? <Avatar uri={avatar.uri} size={26} /> : null}
            </Pressable>
          ) : null}
          <View
            style={[
              avatar !== undefined && local.column,
              highlighted && [local.flash, { backgroundColor: colors.plans.pillBg }],
            ]}
          >
            {deleted ? (
              <View style={rowStyle}>
                <TouchableOpacity
                  activeOpacity={1}
                  onLongPress={longPress}
                  style={[
                    styles.bubble,
                    mine ? styles.bubbleMine : styles.bubbleTheirs,
                    styles.deleted,
                  ]}
                >
                  <Ban size={14} color={colors.textMuted} />
                  <Text style={[styles.msgText, styles.deletedText]}>
                    {message.deletedBy && String(message.deletedBy) !== String(message.sender)
                      ? 'This message was deleted by an admin'
                      : mine
                        ? 'You deleted this message'
                        : 'This message was deleted'}
                  </Text>
                </TouchableOpacity>
              </View>
            ) : null}

            {/* A shared item replying to something: the quote sits above it. */}
            {isShared && quote ? (
              <View style={rowStyle}>
                <View style={local.quoteOnly}>{quote}</View>
              </View>
            ) : null}

            {isShared && isReel ? (
              <View style={rowStyle}>
                <SharedReelCard card={message.reel} onOpen={onOpenReel} onLongPress={longPress} />
              </View>
            ) : null}

            {isShared && isPhoto ? (
              <View style={rowStyle}>
                <ChatPhoto
                  message={message}
                  mine={mine}
                  onOpen={onOpenPhoto}
                  onRetry={onRetry}
                  onLongPress={longPress}
                />
              </View>
            ) : null}

            {isShared && isListing ? (
              <View style={rowStyle}>
                <SharedListingCard
                  kind={message.kind}
                  card={message[message.kind]}
                  onOpen={onOpenListing}
                  onLongPress={longPress}
                />
              </View>
            ) : null}

            {/* The text: the whole message, or a shared item's note. */}
            {showText ? (
              <View style={rowStyle}>
                <TouchableOpacity
                  activeOpacity={failed ? 0.6 : 1}
                  onPress={onTextPress}
                  onLongPress={longPress}
                  delayLongPress={350}
                  accessibilityHint={saved ? 'Double-tap quickly to love it' : undefined}
                  style={
                    big
                      ? local.big
                      : [styles.bubble, mine ? styles.bubbleMine : styles.bubbleTheirs]
                  }
                >
                  {isShared ? null : quote}
                  {big ? (
                    <Text style={local.bigText}>{message.text}</Text>
                  ) : (
                    <LinkText
                      text={message.text}
                      style={[styles.msgText, mine && styles.msgTextMine]}
                      linkColor={colors.verified}
                    />
                  )}
                </TouchableOpacity>
              </View>
            ) : null}

            {!deleted ? (
              <ReactionPills
                reactions={message.reactions}
                userId={userId}
                mine={mine}
                onPick={(emoji) => onReact?.(message, emoji)}
              />
            ) : null}
          </View>
        </View>
      </SwipeToReply>

      <View
        style={[
          styles.metaRow,
          mine ? styles.metaRowMine : null,
          avatar !== undefined && local.indent,
        ]}
      >
        <Text style={styles.metaInline}>{meta}</Text>
        {tick}
      </View>
    </Animated.View>
  );
}

/** A group notice ("Riya made Aman an admin"): a quiet line in the middle. */
function SystemNotice({ message, older, styles }) {
  const { colors } = useTheme();
  const showDay = !older || dayLabel(older.createdAt) !== dayLabel(message.createdAt);
  return (
    <View>
      {showDay && <Text style={styles.day}>{dayLabel(message.createdAt)}</Text>}
      <View style={[local.notice, { backgroundColor: colors.surfaceMuted }]}>
        <Text style={[local.noticeText, { color: colors.textMuted }]}>{message.text}</Text>
      </View>
    </View>
  );
}

export default function MessageBubble(props) {
  return props.message.kind === 'system' ? <SystemNotice {...props} /> : <Bubble {...props} />;
}

const local = StyleSheet.create({
  big: { paddingHorizontal: 2, paddingVertical: 0 },
  bigText: { fontSize: 44, lineHeight: 54 },
  quoteOnly: { maxWidth: '78%' },
  flash: { borderRadius: 12 },
  notice: {
    alignSelf: 'center',
    maxWidth: '86%',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
    marginVertical: 6,
  },
  noticeText: { fontSize: 12, lineHeight: 17, textAlign: 'center' },
  withFace: { flexDirection: 'row', alignItems: 'flex-end' },
  face: { width: 26, height: 26, marginRight: 6, marginBottom: 2 },
  column: { flex: 1 },
  indent: { marginLeft: 32 },
  unread: {
    alignSelf: 'center',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 999,
    marginVertical: 8,
  },
  unreadText: { fontSize: 12, fontWeight: '600' },
});
