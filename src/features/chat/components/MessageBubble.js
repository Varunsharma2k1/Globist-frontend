import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { clockTime, dayLabel } from '../utils/format';
import SharedReelCard from './SharedReelCard';

/**
 * A message bubble plus its day divider and status line ("Sending…", "Seen").
 *
 * Two kinds of message:
 *   text → a normal bubble
 *   reel → a shared tape: its preview card, then the sender's note (if any)
 *          as a normal bubble under it. `onOpenReel(card)` opens the tape.
 *
 * `senderName`: group chats only, shown above the first of a run of
 * messages from the same person.
 */
export default function MessageBubble({
  message,
  older,
  mine,
  seen,
  onRetry,
  onOpenReel,
  styles,
  senderName,
}) {
  const showDay = !older || dayLabel(older.createdAt) !== dayLabel(message.createdAt);
  const failed = message.status === 'failed';
  const isReel = message.kind === 'reel';
  let meta = `${clockTime(message.createdAt)}${seen ? ' · Seen' : ''}`;
  if (message.status === 'sending') meta = 'Sending…';
  if (failed) meta = 'Not sent · tap to retry';

  const rowStyle = [styles.bubbleRow, mine ? styles.rowMine : styles.rowTheirs];

  return (
    <View>
      {showDay && <Text style={styles.day}>{dayLabel(message.createdAt)}</Text>}
      {senderName ? <Text style={[styles.meta, styles.sender]}>{senderName}</Text> : null}

      {isReel ? (
        <View style={rowStyle}>
          <SharedReelCard card={message.reel} onOpen={onOpenReel} />
        </View>
      ) : null}

      {/* The text: the whole message, or a shared tape's note. */}
      {!isReel || message.text ? (
        <View style={rowStyle}>
          <TouchableOpacity
            activeOpacity={failed ? 0.6 : 1}
            disabled={!failed}
            onPress={() => onRetry(message)}
            style={[styles.bubble, mine ? styles.bubbleMine : styles.bubbleTheirs]}
          >
            <Text style={[styles.msgText, mine && styles.msgTextMine]}>{message.text}</Text>
          </TouchableOpacity>
        </View>
      ) : null}

      <Text style={[styles.meta, mine ? styles.metaMine : null]}>{meta}</Text>
    </View>
  );
}
