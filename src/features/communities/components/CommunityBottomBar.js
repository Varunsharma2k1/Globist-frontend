import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { PenLine } from 'lucide-react-native';
import JoinButton from './JoinButton';
import { useTheme } from '../../../hooks/useTheme';
import { SPACING, RADIUS, FONTS, LAYOUT } from '../../../theme';

/**
 * Fixed at the bottom of a community page (replaces the floating button):
 *   'compose' → "Ask or share something" (joined)
 *   'join'    → "Join community"
 *   'banned'  → the ban notice instead
 *   'loading' → nothing yet, so the wrong one never flashes
 * `onHeight` reports its height so the feed can keep the last post clear.
 */
export default function CommunityBottomBar({ mode, onCompose, onJoin, onHeight }) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  if (mode === 'loading') return null;

  return (
    <View
      onLayout={(e) => onHeight?.(e.nativeEvent.layout.height)}
      style={[
        styles.bar,
        {
          paddingBottom: SPACING.sm + insets.bottom,
          backgroundColor: colors.background,
          borderTopColor: colors.divider,
        },
      ]}
    >
      <View style={styles.inner}>
        {mode === 'banned' ? (
          <Text style={[styles.banned, { backgroundColor: colors.errorBg, color: colors.error }]}>
            A moderator has banned you from this community. You can still read, but not post or
            comment.
          </Text>
        ) : mode === 'join' ? (
          <JoinButton joined={false} onPress={onJoin} block />
        ) : (
          <Pressable
            onPress={onCompose}
            style={({ pressed }) => [
              styles.field,
              { backgroundColor: colors.surfaceMuted },
              pressed && styles.pressed,
            ]}
            accessibilityRole="button"
            accessibilityLabel="Ask or share something"
          >
            <PenLine size={17} color={colors.textMuted} />
            <Text style={[styles.fieldText, { color: colors.textMuted }]}>
              Ask or share something
            </Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingTop: SPACING.sm,
    paddingHorizontal: SPACING.lg,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  inner: { width: '100%', maxWidth: LAYOUT.contentMaxWidth, alignSelf: 'center' },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    minHeight: 48,
    paddingHorizontal: SPACING.md,
    borderRadius: RADIUS.pill,
  },
  fieldText: { ...FONTS.body, fontSize: 15, lineHeight: 20, flexShrink: 1 },
  pressed: { opacity: 0.7 },
  banned: {
    ...FONTS.semibold,
    fontSize: 13,
    lineHeight: 18,
    padding: SPACING.md,
    borderRadius: RADIUS.md,
    overflow: 'hidden',
  },
});
