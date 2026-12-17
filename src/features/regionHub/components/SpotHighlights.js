import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '../../../hooks/useTheme';
import { FONTS, SPACING, RADIUS } from '../../../theme';

/** A spot's "Top things to do": numbered cards, name and one line each. */
export default function SpotHighlights({ items }) {
  const { colors } = useTheme();
  return (
    <View style={styles.list}>
      {items.map((h, i) => (
        <View
          key={h.name}
          style={[styles.card, { backgroundColor: colors.surfaceMuted }]}
          accessible
          accessibilityLabel={`${i + 1}. ${h.name}. ${h.note || ''}`}
        >
          <View style={[styles.num, { backgroundColor: colors.accentSoft }]}>
            <Text style={[styles.numText, { color: colors.accent }]}>{i + 1}</Text>
          </View>
          <View style={styles.texts}>
            <Text style={[styles.name, { color: colors.text }]}>{h.name}</Text>
            {h.note ? (
              <Text style={[styles.note, { color: colors.textMuted }]}>{h.note}</Text>
            ) : null}
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: SPACING.sm + 2 },
  card: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: SPACING.md - 4,
    borderRadius: RADIUS.md,
    paddingVertical: SPACING.md - 2,
    paddingHorizontal: SPACING.md - 2,
  },
  num: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  numText: { ...FONTS.display, fontSize: 13 },
  texts: { flex: 1, gap: 2, paddingTop: 2 },
  name: { ...FONTS.semibold, fontSize: 15, lineHeight: 20 },
  note: { ...FONTS.body, fontSize: 13, lineHeight: 18 },
});
