import React from 'react';
import { Text, Pressable, StyleSheet } from 'react-native';
import { Check, Plus, LogOut } from 'lucide-react-native';
import { useTheme } from '../../../hooks/useTheme';
import { SPACING, RADIUS, FONTS } from '../../../theme';

/**
 * Join / Joined pill.
 *   compact → the smaller version used on cards
 *   block   → full width and taller, for a community's own page; once
 *             joined it reads "Leave", since that is what tapping it does
 */
export default function JoinButton({ joined, onPress, compact, block }) {
  const { colors } = useTheme();
  const Icon = joined ? (block ? LogOut : Check) : Plus;
  const fg = joined ? colors.ink : colors.inkContrast;

  return (
    <Pressable
      onPress={onPress}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel={joined ? 'Leave community' : 'Join community'}
      style={({ pressed }) => [
        styles.base,
        compact && styles.compact,
        block && styles.block,
        joined
          ? { backgroundColor: 'transparent', borderWidth: 1.5, borderColor: colors.ink }
          : { backgroundColor: colors.ink },
        pressed && { opacity: 0.8, transform: [{ scale: 0.97 }] },
      ]}
    >
      <Icon size={compact ? 13 : block ? 17 : 15} color={fg} strokeWidth={2.4} />
      <Text
        style={[
          styles.text,
          compact && styles.textCompact,
          block && styles.textBlock,
          { color: fg },
        ]}
      >
        {joined ? (block ? 'Leave' : 'Joined') : block ? 'Join community' : 'Join'}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: SPACING.md + 2,
    paddingVertical: 9,
    borderRadius: RADIUS.pill,
  },
  compact: { paddingHorizontal: SPACING.md, paddingVertical: 6 },
  block: { alignSelf: 'stretch', minHeight: 46, paddingVertical: 12 },
  text: { ...FONTS.heading, fontSize: 14, lineHeight: 19 },
  textCompact: { fontSize: 12, lineHeight: 16 },
  textBlock: { fontSize: 15, lineHeight: 20 },
});
