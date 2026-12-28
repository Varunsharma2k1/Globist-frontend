import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import { useTheme } from '../../../hooks/useTheme';
import { FONTS } from '../../../theme';
import { groupReactions } from '../utils/reactions';

/**
 * The reactions under a bubble: "❤️ 2  😂". Each one fades in. My own is
 * outlined; tapping a pill reacts with that emoji (again = take it off).
 */
export default function ReactionPills({ reactions, userId, mine, onPick }) {
  const { colors } = useTheme();
  const groups = groupReactions(reactions, userId);
  if (!groups.length) return null;
  return (
    <View style={[styles.row, mine ? styles.right : styles.left]}>
      {groups.map((g) => (
        <Animated.View
          key={g.emoji}
          entering={FadeIn.duration(160)}
          exiting={FadeOut.duration(120)}
        >
          <Pressable
            onPress={() => onPick(g.emoji)}
            hitSlop={4}
            accessibilityRole="button"
            accessibilityLabel={`${g.emoji} ${g.count}${g.mine ? ', yours. Tap to remove' : ''}`}
            style={[
              styles.pill,
              {
                backgroundColor: colors.surface,
                borderColor: g.mine ? colors.ink : colors.divider,
              },
            ]}
          >
            <Text style={styles.emoji}>{g.emoji}</Text>
            {g.count > 1 ? (
              <Text style={[styles.count, { color: colors.ink }]}>{g.count}</Text>
            ) : null}
          </Pressable>
        </Animated.View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 4, marginTop: -6, paddingHorizontal: 8 },
  right: { justifyContent: 'flex-end' },
  left: { justifyContent: 'flex-start' },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    height: 24,
    paddingHorizontal: 7,
    borderRadius: 12,
    borderWidth: 1,
  },
  emoji: { fontSize: 13, lineHeight: 17 },
  count: { ...FONTS.semibold, fontSize: 12, lineHeight: 16 },
});
