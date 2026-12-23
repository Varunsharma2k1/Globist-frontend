import React, { useState } from 'react';
import { View, Text, Pressable, Platform, StyleSheet } from 'react-native';
import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { CalendarDays, X } from 'lucide-react-native';
import { useTheme } from '../hooks/useTheme';
import BottomSheet from './BottomSheet';
import { SPACING, RADIUS, FONTS } from '../theme';

const show = (d) =>
  d
    ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
    : null;

/**
 * Tap → the phone's own calendar (Android dialog / iOS inline calendar in a
 * sheet). `value` and `onChange` use ISO strings (or null).
 */
export default function DateField({
  label,
  value,
  onChange,
  minimumDate = new Date(),
  placeholder = 'Pick a date',
  style,
}) {
  const { colors } = useTheme();
  const [iosOpen, setIosOpen] = useState(false);
  const [draft, setDraft] = useState(null);
  const current = value ? new Date(value) : minimumDate;

  const open = () => {
    if (Platform.OS === 'android') {
      DateTimePickerAndroid.open({
        value: current,
        mode: 'date',
        minimumDate,
        onChange: (e, d) => {
          if (e.type === 'set' && d) onChange(d.toISOString());
        },
      });
    } else {
      setDraft(current);
      setIosOpen(true);
    }
  };

  return (
    <View style={[styles.wrap, style]}>
      {label ? <Text style={[styles.label, { color: colors.text }]}>{label}</Text> : null}
      <Pressable
        onPress={open}
        accessibilityRole="button"
        accessibilityLabel={`${label || 'Date'}: ${show(value) || 'not set'}`}
        style={[styles.box, { backgroundColor: colors.surfaceMuted }]}
      >
        <CalendarDays size={18} color={colors.textMuted} />
        <Text
          style={[styles.value, { color: value ? colors.text : colors.textMuted }]}
          numberOfLines={1}
        >
          {show(value) || placeholder}
        </Text>
        {value ? (
          <Pressable onPress={() => onChange(null)} hitSlop={10} accessibilityLabel="Clear date">
            <X size={16} color={colors.textMuted} />
          </Pressable>
        ) : null}
      </Pressable>

      {Platform.OS === 'ios' && (
        // Shared sheet (fading backdrop, glide, pull the handle to close).
        // Only the handle drags, so swiping the calendar's months still works.
        <BottomSheet
          visible={iosOpen}
          onClose={() => setIosOpen(false)}
          style={{ backgroundColor: colors.surface }}
        >
          <View style={styles.sheet}>
            <View style={styles.sheetBar}>
              <Pressable onPress={() => setIosOpen(false)} hitSlop={10}>
                <Text style={[styles.action, { color: colors.textMuted }]}>Cancel</Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  onChange(draft.toISOString());
                  setIosOpen(false);
                }}
                hitSlop={10}
              >
                <Text style={[styles.action, { color: colors.ink }]}>Done</Text>
              </Pressable>
            </View>
            <DateTimePicker
              value={draft || current}
              mode="date"
              display="inline"
              minimumDate={minimumDate}
              onChange={(_, d) => d && setDraft(d)}
            />
          </View>
        </BottomSheet>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginBottom: SPACING.md },
  label: { ...FONTS.semibold, fontSize: 14, marginBottom: SPACING.xs },
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md,
    minHeight: 48,
  },
  value: { ...FONTS.body, fontSize: 15, flex: 1 },
  sheet: { paddingBottom: SPACING.xl },
  sheetBar: { flexDirection: 'row', justifyContent: 'space-between', padding: SPACING.md },
  action: { ...FONTS.semibold, fontSize: 16 },
});
