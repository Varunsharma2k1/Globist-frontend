import React from 'react';
import { Text, StyleSheet } from 'react-native';
import Reanimated, { FadeIn, FadeOut } from 'react-native-reanimated';
import PressableScale from '../../../components/PressableScale';
import { useTheme } from '../../../hooks/useTheme';
import { FONTS, SPACING } from '../../../theme';

/** "Try: riya.kapoor_ · riya.kapoor.travels…": free usernames to tap when yours is taken. */
export default function UsernameSuggestions({ suggestions, onPick }) {
  const { colors } = useTheme();
  if (!suggestions?.length) return null;
  return (
    <Reanimated.View
      entering={FadeIn.duration(180)}
      exiting={FadeOut.duration(120)}
      style={styles.row}
    >
      <Text style={[styles.label, { color: colors.textMuted }]}>Try</Text>
      {suggestions.map((s) => (
        <PressableScale
          key={s}
          onPress={() => onPick(s)}
          scaleTo={0.95}
          style={[
            styles.chip,
            { backgroundColor: colors.home.chipBg, borderColor: colors.home.chipBorder },
          ]}
          accessibilityRole="button"
          accessibilityLabel={`Use ${s}`}
        >
          <Text style={[styles.chipText, { color: colors.ink }]} numberOfLines={1}>
            {s}
          </Text>
        </PressableScale>
      ))}
    </Reanimated.View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
    marginBottom: SPACING.md,
  },
  label: { ...FONTS.body, fontSize: 12, lineHeight: 16 },
  chip: {
    height: 30,
    paddingHorizontal: 12,
    borderRadius: 999,
    borderWidth: 1,
    justifyContent: 'center',
    maxWidth: '100%',
  },
  chipText: { ...FONTS.semibold, fontSize: 13, lineHeight: 17 },
});
