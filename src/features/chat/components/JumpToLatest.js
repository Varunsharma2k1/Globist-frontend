import React from 'react';
import { Text, Pressable, StyleSheet } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import { ChevronDown } from 'lucide-react-native';
import { useTheme } from '../../../hooks/useTheme';
import { FONTS } from '../../../theme';

/** Scrolled up in a chat: a round button back to the latest, with new-message count. */
export default function JumpToLatest({ count, onPress }) {
  const { colors } = useTheme();
  return (
    <Animated.View
      entering={FadeIn.duration(160)}
      exiting={FadeOut.duration(120)}
      style={styles.wrap}
    >
      <Pressable
        onPress={onPress}
        hitSlop={6}
        accessibilityRole="button"
        accessibilityLabel={count ? `${count} new messages. Go to latest` : 'Go to latest message'}
        style={[styles.btn, { backgroundColor: colors.surface, borderColor: colors.divider }]}
      >
        <ChevronDown size={22} color={colors.ink} />
      </Pressable>
      {count ? (
        <Animated.View
          entering={FadeIn.duration(160)}
          style={[styles.badge, { backgroundColor: colors.plans.unreadBg }]}
        >
          <Text style={[styles.badgeText, { color: colors.plans.unreadText }]}>
            {count > 99 ? '99+' : count}
          </Text>
        </Animated.View>
      ) : null}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', right: 14, bottom: 12 },
  btn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 4,
  },
  badge: {
    position: 'absolute',
    top: -6,
    right: -4,
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    paddingHorizontal: 5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { ...FONTS.semibold, fontSize: 11 },
});
