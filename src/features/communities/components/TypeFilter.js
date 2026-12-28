import React from 'react';
import { ScrollView, Pressable, Text, StyleSheet } from 'react-native';
import { useTheme } from '../../../hooks/useTheme';
import { NEW_POST_TYPES } from '../../../data/communities';
import { SPACING, FONTS } from '../../../theme';

/**
 * Filters above a community's feed, as plain text in one scrolling row:
 * All / Questions / Trips to join / Trip reports. The chosen one is
 * semibold ink, the rest regular and muted. `value` is a post type id, or
 * null for All.
 */
export default function TypeFilter({ value, onChange }) {
  const { colors } = useTheme();
  const options = [{ id: null, plural: 'All' }, ...NEW_POST_TYPES];

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.row}
      accessibilityRole="tablist"
    >
      {options.map((t) => {
        const active = t.id === value;
        return (
          <Pressable
            key={t.id || 'all'}
            onPress={() => onChange(t.id)}
            style={({ pressed }) => [styles.item, pressed && styles.pressed]}
            accessibilityRole="tab"
            accessibilityLabel={`Show ${t.plural.toLowerCase()}`}
            accessibilityState={{ selected: active }}
          >
            <Text
              style={[
                active ? styles.active : styles.idle,
                { color: active ? colors.ink : colors.textMuted },
              ]}
            >
              {t.plural}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { gap: SPACING.lg, paddingHorizontal: SPACING.lg },
  item: { minHeight: 44, justifyContent: 'center' },
  pressed: { opacity: 0.6 },
  active: { ...FONTS.semibold, fontSize: 15, lineHeight: 20 },
  idle: { ...FONTS.body, fontSize: 15, lineHeight: 20 },
});
