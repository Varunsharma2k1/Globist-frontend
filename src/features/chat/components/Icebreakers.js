import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useTheme } from '../../../hooks/useTheme';
import { FONTS, SPACING, RADIUS } from '../../../theme';

const GROUP = ['Hi everyone', 'Where should we go?', 'Count me in', 'When is everyone free?'];
const ONE_TO_ONE = ['Hi', 'Where was your last tape shot?', 'Planning a trip soon?'];

/** An empty chat: a short prompt and a few one-tap openers. */
export default function Icebreakers({ title, group, onSend }) {
  const { colors } = useTheme();
  const lines = group ? GROUP : ONE_TO_ONE;
  return (
    <View style={styles.wrap}>
      <Text style={[styles.title, { color: colors.heading }]}>
        {group ? `Start the conversation in ${title}` : `Start a conversation with ${title}`}
      </Text>
      <Text style={[styles.sub, { color: colors.textMuted }]}>Or tap a suggestion to send it</Text>
      <View style={styles.chips}>
        {lines.map((t) => (
          <Animated.View key={t} entering={FadeIn.duration(200)}>
            <Pressable
              onPress={() => onSend(t)}
              accessibilityRole="button"
              accessibilityLabel={`Send: ${t}`}
              style={({ pressed }) => [
                styles.chip,
                { backgroundColor: colors.surfaceMuted },
                pressed && styles.pressed,
              ]}
            >
              <Text style={[styles.chipText, { color: colors.ink }]}>{t}</Text>
            </Pressable>
          </Animated.View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: SPACING.lg },
  title: { ...FONTS.heading, fontSize: 18, marginTop: SPACING.sm, textAlign: 'center' },
  sub: { ...FONTS.body, fontSize: 13, marginTop: 2 },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: SPACING.sm,
    marginTop: SPACING.md,
  },
  chip: { paddingHorizontal: 14, height: 38, borderRadius: RADIUS.pill, justifyContent: 'center' },
  chipText: { ...FONTS.semibold, fontSize: 14 },
  pressed: { opacity: 0.7 },
});
