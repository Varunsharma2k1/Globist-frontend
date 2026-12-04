import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { Plus, Trash2 } from 'lucide-react-native';
import Input from '../../../../components/Input';
import DateField from '../../../../components/DateField';
import ChipRow from '../ChipRow';
import { useTheme } from '../../../../hooks/useTheme';
import { DEPARTURE_STATUS, localDay, dayToDate, addDay } from '../../utils/portal';
import { getFormStyles } from './styles';

const STATUSES = Object.keys(DEPARTURE_STATUS);

/**
 * Fixed departure batches ("04 Dec – 10 Dec · Seats available"). Picking a
 * start fills the end from the trip's length; both stay editable. Travellers
 * can only book these dates.
 */
export default function DeparturesEditor({ departures, onChange, spanDays }) {
  const { colors } = useTheme();
  const styles = getFormStyles(colors);
  const update = (i, patch) =>
    onChange(departures.map((b, j) => (j === i ? { ...b, ...patch } : b)));
  const remove = (i) => onChange(departures.filter((_, j) => j !== i));
  const add = () => {
    // Next batch: a week after the last one, same length.
    const last = departures[departures.length - 1];
    const start = last ? addDay(last.start, 7) : null;
    onChange([
      ...departures,
      { start, end: start ? addDay(start, spanDays - 1) : null, seatsLeft: '', status: 'open' },
    ]);
  };

  return (
    <View>
      <Text style={styles.section}>Departure dates</Text>
      <Text style={styles.hint}>
        Each batch travellers can book. Past dates are removed when you save.
      </Text>
      {departures.map((b, i) => (
        <View key={i} style={styles.card}>
          <View style={styles.cardHead}>
            <Text style={styles.cardTitle}>Batch {i + 1}</Text>
            <Pressable
              onPress={() => remove(i)}
              hitSlop={10}
              accessibilityLabel={`Remove batch ${i + 1}`}
            >
              <Trash2 size={18} color={colors.textMuted} />
            </Pressable>
          </View>
          <View style={styles.two}>
            <DateField
              label="Starts"
              value={dayToDate(b.start)}
              onChange={(iso) => {
                const start = localDay(iso);
                update(i, { start, end: addDay(start, spanDays - 1) });
              }}
              style={styles.half}
            />
            <DateField
              label="Ends"
              value={dayToDate(b.end)}
              minimumDate={dayToDate(b.start) || new Date()}
              onChange={(iso) => update(i, { end: localDay(iso) })}
              style={styles.half}
            />
          </View>
          <ChipRow
            options={STATUSES}
            value={b.status}
            onChange={(status) => update(i, { status })}
            format={(s) => DEPARTURE_STATUS[s]}
          />
          <Input
            label="Seats left (optional)"
            value={b.seatsLeft}
            onChangeText={(v) => update(i, { seatsLeft: v.replace(/[^0-9]/g, '') })}
            keyboardType="number-pad"
            maxLength={3}
          />
        </View>
      ))}
      <Pressable onPress={add} style={styles.addBtn} accessibilityRole="button">
        <Plus size={18} color={colors.ink} />
        <Text style={styles.addBtnText}>Add departure</Text>
      </Pressable>
    </View>
  );
}
