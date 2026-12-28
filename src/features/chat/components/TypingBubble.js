import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import { useTheme } from '../../../hooks/useTheme';
import { FONTS } from '../../../theme';
import { TypingDots } from '../../home/components/sections/motion';

/** A bubble with bouncing dots at the bottom of the chat while someone types. */
export default function TypingBubble({ name, styles: chat }) {
  const { colors } = useTheme();
  return (
    <Animated.View entering={FadeIn.duration(160)} exiting={FadeOut.duration(160)}>
      {typeof name === 'string' && name ? (
        <Text style={[chat.meta, styles.name]}>{name}</Text>
      ) : null}
      <View style={[chat.bubbleRow, chat.rowTheirs]}>
        <View
          style={[chat.bubble, chat.bubbleTheirs, styles.bubble]}
          accessibilityLabel={`${typeof name === 'string' && name ? name : 'Someone'} is typing`}
        >
          <TypingDots color={colors.textMuted} />
        </View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  name: { ...FONTS.semibold, marginTop: 8 },
  bubble: { paddingVertical: 14 },
});
