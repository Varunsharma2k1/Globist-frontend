import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { clockTime, dayLabel } from '../utils/format';

/** A message bubble plus its day divider and status line ("Sending…", "Seen"). */
/**
 * `senderName`: group chats only, shown above the first of a run of
 * messages from the same person.
 */
export default function MessageBubble({ message, older, mine, seen, onRetry, styles, senderName }) {
  const showDay = !older || dayLabel(older.createdAt) !== dayLabel(message.createdAt);
  const failed = message.status === 'failed';
  let meta = `${clockTime(message.createdAt)}${seen ? ' · Seen' : ''}`;
  if (message.status === 'sending') meta = 'Sending…';
  if (failed) meta = 'Not sent · tap to retry';

  return (
    <View>
      {showDay && <Text style={styles.day}>{dayLabel(message.createdAt)}</Text>}
      {senderName ? <Text style={[styles.meta, styles.sender]}>{senderName}</Text> : null}
      <View style={[styles.bubbleRow, mine ? styles.rowMine : styles.rowTheirs]}>
        <TouchableOpacity
          activeOpacity={failed ? 0.6 : 1}
          disabled={!failed}
          onPress={() => onRetry(message)}
          style={[styles.bubble, mine ? styles.bubbleMine : styles.bubbleTheirs]}
        >
          <Text style={[styles.msgText, mine && styles.msgTextMine]}>{message.text}</Text>
        </TouchableOpacity>
      </View>
      <Text style={[styles.meta, mine ? styles.metaMine : null]}>{meta}</Text>
    </View>
  );
}
