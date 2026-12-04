import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { Plus, Trash2 } from 'lucide-react-native';
import Input from '../../../../components/Input';
import SettingsToggle from '../../../../components/SettingsToggle';
import ChipRow from '../ChipRow';
import { useTheme } from '../../../../hooks/useTheme';
import { MEALS, cap } from '../../utils/portal';
import { getFormStyles } from './styles';

export const EMPTY_DAY = { title: '', description: '', stay: '', meals: [] };

/**
 * Day-by-day plan. "Day 0" is for trips that start with an overnight
 * journey (e.g. the Delhi → Manali bus) so Day 1 is the first day there.
 */
export default function ItineraryEditor({ days, dayZero, onChange, onDayZero }) {
  const { colors } = useTheme();
  const styles = getFormStyles(colors);
  const first = dayZero ? 0 : 1;
  const setDay = (i, key, value) =>
    onChange(days.map((d, j) => (j === i ? { ...d, [key]: value } : d)));

  return (
    <View>
      <Text style={styles.section}>Day by day</Text>
      <View style={styles.toggleRow}>
        <View style={styles.toggleText}>
          <Text style={styles.label}>Starts with an overnight journey</Text>
          <Text style={styles.hint}>Numbers the first day as Day 0.</Text>
        </View>
        <SettingsToggle value={dayZero} onValueChange={onDayZero} />
      </View>
      {days.map((d, i) => (
        <View key={i} style={styles.card}>
          <View style={styles.cardHead}>
            <Text style={styles.cardTitle}>Day {i + first}</Text>
            <Pressable
              onPress={() => onChange(days.filter((_, j) => j !== i))}
              hitSlop={10}
              accessibilityLabel={`Remove day ${i + first}`}
            >
              <Trash2 size={18} color={colors.textMuted} />
            </Pressable>
          </View>
          <Input
            label="Title"
            value={d.title}
            onChangeText={(v) => setDay(i, 'title', v)}
            placeholder="Manali arrival | Cafe hopping"
            maxLength={100}
          />
          <Input
            label="What happens"
            value={d.description}
            onChangeText={(v) => setDay(i, 'description', v)}
            multiline
            maxLength={1000}
          />
          <Text style={styles.label}>Meals included</Text>
          <ChipRow
            options={MEALS}
            value={d.meals}
            onChange={(v) => setDay(i, 'meals', v)}
            format={cap}
            multi
          />
          <Input
            label="Stay"
            value={d.stay}
            onChangeText={(v) => setDay(i, 'stay', v)}
            placeholder="Hotel, Manali · or blank for travel nights"
            maxLength={100}
          />
        </View>
      ))}
      <Pressable
        onPress={() => onChange([...days, { ...EMPTY_DAY }])}
        style={styles.addBtn}
        accessibilityRole="button"
      >
        <Plus size={18} color={colors.ink} />
        <Text style={styles.addBtnText}>Add day {days.length + first}</Text>
      </Pressable>
    </View>
  );
}
