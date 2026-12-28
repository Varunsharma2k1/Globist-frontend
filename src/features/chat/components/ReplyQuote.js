import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { useTheme } from '../../../hooks/useTheme';
import { FONTS } from '../../../theme';

/**
 * The quoted message at the top of a reply bubble: who said it and the
 * first lines. Tap to jump to it. A quote of a deleted message says so.
 */
export default function ReplyQuote({ reply, who, onPress }) {
  const { colors } = useTheme();
  const text = reply.deleted ? 'This message was deleted' : reply.text || 'Message';
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole="button"
      accessibilityLabel={`Reply to ${who}: ${text}. Tap to see it`}
      style={[styles.box, { backgroundColor: colors.background + 'AA' }]}
    >
      <View style={[styles.bar, { backgroundColor: colors.plans.stageVote }]} />
      <View style={styles.body}>
        <Text style={[styles.who, { color: colors.plans.pillText }]} numberOfLines={1}>
          {who}
        </Text>
        <Text
          style={[styles.text, { color: colors.textMuted }, reply.deleted && styles.italic]}
          numberOfLines={2}
        >
          {text}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  box: { flexDirection: 'row', borderRadius: 10, overflow: 'hidden', marginBottom: 6 },
  bar: { width: 3 },
  body: { flexShrink: 1, paddingHorizontal: 8, paddingVertical: 5 },
  who: { ...FONTS.semibold, fontSize: 12, lineHeight: 16 },
  text: { ...FONTS.body, fontSize: 13, lineHeight: 17 },
  italic: { fontStyle: 'italic' },
});
