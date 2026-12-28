import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import Animated, { FadeInDown, FadeOutDown } from 'react-native-reanimated';
import { Reply, Pencil, X } from 'lucide-react-native';
import { useTheme } from '../../../hooks/useTheme';
import { FONTS, SPACING } from '../../../theme';

/**
 * Above the composer while replying ("Replying to Riya") or editing one of
 * my messages ("Editing message"), with ✕ to stop.
 */
export default function ReplyBar({ mode = 'reply', who, text, onCancel }) {
  const Icon = mode === 'edit' ? Pencil : Reply;
  const { colors } = useTheme();
  return (
    <Animated.View
      entering={FadeInDown.duration(180)}
      exiting={FadeOutDown.duration(140)}
      style={[styles.bar, { backgroundColor: colors.background, borderTopColor: colors.divider }]}
    >
      <Icon size={18} color={colors.plans.stageVote} />
      <View style={styles.body}>
        <Text style={[styles.who, { color: colors.plans.pillText }]} numberOfLines={1}>
          {mode === 'edit' ? 'Editing message' : `Replying to ${who}`}
        </Text>
        <Text style={[styles.text, { color: colors.textMuted }]} numberOfLines={1}>
          {text || 'Message'}
        </Text>
      </View>
      <Pressable
        onPress={onCancel}
        hitSlop={10}
        accessibilityRole="button"
        accessibilityLabel={mode === 'edit' ? 'Cancel editing' : 'Cancel reply'}
      >
        <X size={18} color={colors.textMuted} />
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm + 2,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  body: { flex: 1 },
  who: { ...FONTS.semibold, fontSize: 13, lineHeight: 17 },
  text: { ...FONTS.body, fontSize: 13, lineHeight: 17 },
});
