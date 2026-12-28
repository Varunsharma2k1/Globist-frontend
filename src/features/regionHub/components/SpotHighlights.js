import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '../../../hooks/useTheme';
import { FONTS, SPACING, RADIUS } from '../../../theme';

/**
 * A spot's "Top things to do": one outlined list, numbered rows split by thin
 * lines. No grey fill, so it reads cleanly on black in dark mode.
 */
export default function SpotHighlights({ items }) {
  const { colors } = useTheme();
  const dark = colors.mode === 'dark';
  return (
    <View
      style={[
        styles.list,
        { borderColor: colors.divider, backgroundColor: dark ? 'transparent' : colors.surface },
      ]}
    >
      {items.map((h, i) => (
        <View
          key={h.name}
          style={[
            styles.row,
            i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.divider },
          ]}
          accessible
          accessibilityLabel={`${i + 1}. ${h.name}. ${h.note || ''}`}
        >
          <View style={[styles.num, { borderColor: colors.accent }]}>
            <Text style={[styles.numText, { color: colors.accent }]}>{i + 1}</Text>
          </View>
          <View style={styles.texts}>
            <Text style={[styles.name, { color: colors.heading }]}>{h.name}</Text>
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
  list: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: RADIUS.lg,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: SPACING.md - 2,
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.md,
  },
  num: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  numText: { ...FONTS.semibold, fontSize: 12 },
  texts: { flex: 1, gap: 3 },
  name: { ...FONTS.semibold, fontSize: 15, lineHeight: 20 },
  note: { ...FONTS.body, fontSize: 13, lineHeight: 18 },
});
