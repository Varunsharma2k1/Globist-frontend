import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { useTheme } from '../../../hooks/useTheme';
import { SPACING, RADIUS, FONTS } from '../../../theme';

/** Pill picker. `multi` lets several be selected (value is then an array). */
export default function ChipRow({ options, value, onChange, multi = false, format = (x) => x }) {
  const { colors } = useTheme();
  const isOn = (o) => (multi ? (value || []).includes(o) : value === o);
  const toggle = (o) => {
    if (!multi) return onChange(o);
    const cur = value || [];
    onChange(cur.includes(o) ? cur.filter((x) => x !== o) : [...cur, o]);
  };
  return (
    <View style={styles.row}>
      {options.map((o) => {
        const on = isOn(o);
        return (
          <Pressable
            key={o}
            onPress={() => toggle(o)}
            accessibilityRole={multi ? 'checkbox' : 'radio'}
            accessibilityState={{ checked: on }}
            style={[styles.chip, { backgroundColor: on ? colors.ink : colors.surfaceMuted }]}
          >
            <Text style={[styles.text, { color: on ? colors.inkContrast : colors.text }]}>
              {format(o)}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm, marginBottom: SPACING.md },
  chip: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm - 2,
    borderRadius: RADIUS.pill,
  },
  text: { ...FONTS.semibold, fontSize: 13 },
});
