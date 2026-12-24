import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { Check, CheckCheck, Clock3, Ban } from 'lucide-react-native';
import { useTheme } from '../../../hooks/useTheme';
import { clockTime, dayLabel } from '../utils/format';
import SharedReelCard from './SharedReelCard';
import SharedListingCard from './SharedListingCard';
import ChatPhoto from './ChatPhoto';

/**
 * A message bubble plus its day divider and status line. On my messages:
 * 🕓 sending · ✓ sent · blue ✓✓ seen by the other person (1:1 chats; a group
 * shows ✓ once sent). Long-press any message → `onLongPress(message)`
 * (delete options). A message deleted for everyone shows a placeholder.
 *
 * Two kinds of message:
 *   text → a normal bubble
 *   reel → a shared tape: its preview card, then the sender's note (if any)
 *          as a normal bubble under it. `onOpenReel(card)` opens the tape.
 *   trip / stay → a shared trip or stay card, the same way.
 *          `onOpenListing(kind, card)` opens its page.
 *   image → a photo (`onOpenPhoto(uri)` shows it full screen), then its
 *          caption, if any, as a normal bubble.
 *
 * `senderName`: group chats only, shown above the first of a run of
 * messages from the same person.
 */
export default function MessageBubble({
  message,
  older,
  mine,
  read,
  onRetry,
  onLongPress,
  onOpenReel,
  onOpenListing,
  onOpenPhoto,
  styles,
  senderName,
}) {
  const showDay = !older || dayLabel(older.createdAt) !== dayLabel(message.createdAt);
  const failed = message.status === 'failed';
  const isReel = message.kind === 'reel';
  const isListing = message.kind === 'trip' || message.kind === 'stay';
  const isPhoto = message.kind === 'image';
  const { colors } = useTheme();
  const deleted = Boolean(message.deleted);
  const isShared = !deleted && (isReel || isListing || isPhoto);
  const sending = message.status === 'sending';
  let meta = clockTime(message.createdAt);
  if (sending) meta = 'Sending…';
  if (failed) meta = 'Not sent · tap to retry';
  // Nothing to do on a bubble that isn't saved yet.
  const longPress = message.status ? undefined : () => onLongPress?.(message);
  let tick = null;
  if (mine && !failed && !deleted) {
    if (sending) tick = <Clock3 size={12} color={colors.textMuted} />;
    else if (read)
      tick = <CheckCheck size={14} color={colors.verified} accessibilityLabel="Seen" />;
    else tick = <Check size={14} color={colors.textMuted} accessibilityLabel="Sent" />;
  }

  const rowStyle = [styles.bubbleRow, mine ? styles.rowMine : styles.rowTheirs];

  return (
    <View>
      {showDay && <Text style={styles.day}>{dayLabel(message.createdAt)}</Text>}
      {senderName ? <Text style={[styles.meta, styles.sender]}>{senderName}</Text> : null}

      {deleted ? (
        <View style={rowStyle}>
          <TouchableOpacity
            activeOpacity={1}
            onLongPress={longPress}
            style={[styles.bubble, mine ? styles.bubbleMine : styles.bubbleTheirs, styles.deleted]}
          >
            <Ban size={14} color={colors.textMuted} />
            <Text style={[styles.msgText, styles.deletedText]}>
              {mine ? 'You deleted this message' : 'This message was deleted'}
            </Text>
          </TouchableOpacity>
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
      {!deleted && (!isShared || message.text) ? (
        <View style={rowStyle}>
          <TouchableOpacity
            activeOpacity={failed ? 0.6 : 1}
            onPress={failed ? () => onRetry(message) : undefined}
            onLongPress={longPress}
            delayLongPress={350}
            style={[styles.bubble, mine ? styles.bubbleMine : styles.bubbleTheirs]}
          >
            <Text style={[styles.msgText, mine && styles.msgTextMine]}>{message.text}</Text>
          </TouchableOpacity>
        </View>
      ) : null}

      <View style={[styles.metaRow, mine ? styles.metaRowMine : null]}>
        <Text style={styles.metaInline}>{meta}</Text>
        {tick}
      </View>
    </View>
  );
}
