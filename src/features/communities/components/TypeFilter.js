import React from 'react';
import { ScrollView, Pressable, Text, StyleSheet } from 'react-native';
import { useTheme } from '../../../hooks/useTheme';
import { NEW_POST_TYPES } from '../../../data/communities';
import { SPACING, RADIUS, FONTS } from '../../../theme';

/**
 * Chips above a community's feed: All / Questions / Trips to join / Trip reports.
 * `value` is a post type id, or null for All.
 */
export default function TypeFilter({ value, onChange }) {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const options = [{ id: null, plural: 'All' }, ...NEW_POST_TYPES];

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.row}
    >
      {options.map((t) => {
        const active = t.id === value;
        return (
          <Pressable
            key={t.id || 'all'}
            onPress={() => onChange(t.id)}
            style={[styles.chip, { backgroundColor: active ? colors.ink : colors.surfaceMuted }]}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
          >
            <Text style={[styles.text, { color: active ? colors.inkContrast : colors.text }]}>
              {t.plural}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

function getStyles() {
  return StyleSheet.create({
    row: { gap: SPACING.sm, paddingHorizontal: SPACING.lg, paddingVertical: SPACING.sm },
    chip: { paddingHorizontal: SPACING.md, paddingVertical: 7, borderRadius: RADIUS.pill },
    text: { ...FONTS.semibold, fontSize: 14, lineHeight: 19 },
  });
}
