import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Check } from 'lucide-react-native';
import BottomSheet, { useHeldValue } from '../../../../components/BottomSheet';
import { useTheme } from '../../../../hooks/useTheme';
import { FONTS, SPACING } from '../../../../theme';

/**
 * Pick one of a few options for a group setting ("All members" / "Only
 * admins"), WhatsApp-style. `choice`: { title, hint, value, options:
 * [{ value, label }] } or null when closed.
 */
export default function ChoiceSheet({ choice, onPick, onClose }) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const c = useHeldValue(choice) || { options: [] };
  return (
    <BottomSheet visible={Boolean(choice)} onClose={onClose} dragBody>
      <View style={[styles.wrap, { paddingBottom: insets.bottom + SPACING.md }]}>
        <Text style={[styles.title, { color: colors.heading }]}>{c.title}</Text>
        {c.hint ? <Text style={[styles.hint, { color: colors.textMuted }]}>{c.hint}</Text> : null}
        {c.options.map((o) => {
          const on = o.value === c.value;
          return (
            <Pressable
              key={String(o.value)}
              onPress={() => onPick(o.value)}
              accessibilityRole="radio"
              accessibilityState={{ selected: on }}
              style={({ pressed }) => [
                styles.row,
                pressed && { backgroundColor: colors.surfaceMuted },
              ]}
            >
              <Text style={[styles.label, { color: colors.ink }]}>{o.label}</Text>
              {on ? <Check size={20} color={colors.ink} strokeWidth={2.4} /> : null}
            </Pressable>
          );
        })}
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingTop: SPACING.xs },
  title: { ...FONTS.heading, fontSize: 17, paddingHorizontal: SPACING.lg },
  hint: {
    ...FONTS.body,
    fontSize: 13,
    lineHeight: 18,
    paddingHorizontal: SPACING.lg,
    marginTop: 2,
    marginBottom: SPACING.sm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    height: 52,
  },
  label: { ...FONTS.semibold, fontSize: 15 },
});
