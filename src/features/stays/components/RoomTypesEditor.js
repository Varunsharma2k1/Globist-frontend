import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { Plus, Trash2 } from 'lucide-react-native';
import Input from '../../../components/Input';
import ChipRow from '../../agency/components/ChipRow';
import { getFormStyles } from '../../agency/components/tripForm/styles';
import { useTheme } from '../../../hooks/useTheme';

const KIND_LABEL = { dorm: 'Dorm (per bed)', private: 'Private room' };
const GENDER_LABEL = { mixed: 'Mixed', female: 'Female only', male: 'Male only' };
const digits = (v) => v.replace(/[^\d]/g, '');

export const newRoom = () => ({
  key: `${Date.now()}-${Math.random()}`,
  name: '',
  kind: 'dorm',
  sleeps: '2',
  units: '',
  pricePerNight: '',
  gender: 'mixed',
});

/**
 * Room types for a property. A dorm is sold per bed (units = beds); a
 * private room per room (units = rooms, sleeps = guests per room). Existing
 * types keep their _id so bookings stay linked to them.
 */
export default function RoomTypesEditor({ rooms, onChange }) {
  const { colors } = useTheme();
  const f = getFormStyles(colors);
  const patch = (i, key) => (value) =>
    onChange(rooms.map((r, j) => (j === i ? { ...r, [key]: value } : r)));
  const remove = (i) => onChange(rooms.filter((_, j) => j !== i));

  return (
    <View>
      <Text style={f.section}>Room types</Text>
      <Text style={f.hint}>
        Dorms are sold per bed, private rooms per room. Set how many you have; bookings stop when a
        night is full.
      </Text>
      {rooms.map((r, i) => (
        <View key={r._id || r.key} style={f.card}>
          <View style={f.cardHead}>
            <Text style={f.cardTitle}>{r.name || `Room type ${i + 1}`}</Text>
            <Pressable
              onPress={() => remove(i)}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel={`Remove ${r.name || `room type ${i + 1}`}`}
            >
              <Trash2 size={18} color={colors.textMuted} />
            </Pressable>
          </View>
          <ChipRow
            options={['dorm', 'private']}
            value={r.kind}
            onChange={patch(i, 'kind')}
            format={(k) => KIND_LABEL[k]}
          />
          <Input
            label="Name *"
            value={r.name}
            onChangeText={patch(i, 'name')}
            placeholder={r.kind === 'dorm' ? '6-bed mixed dorm' : 'Private double with balcony'}
            maxLength={60}
          />
          <View style={f.two}>
            <View style={f.half}>
              <Input
                label={r.kind === 'dorm' ? 'Beds *' : 'Rooms *'}
                value={String(r.units)}
                onChangeText={(v) => patch(i, 'units')(digits(v))}
                keyboardType="number-pad"
                maxLength={3}
              />
            </View>
            <View style={f.half}>
              <Input
                label={r.kind === 'dorm' ? '₹ per bed / night *' : '₹ per room / night *'}
                value={String(r.pricePerNight)}
                onChangeText={(v) => patch(i, 'pricePerNight')(digits(v))}
                keyboardType="number-pad"
                maxLength={6}
              />
            </View>
          </View>
          {r.kind === 'private' ? (
            <Input
              label="Guests per room *"
              value={String(r.sleeps)}
              onChangeText={(v) => patch(i, 'sleeps')(digits(v))}
              keyboardType="number-pad"
              maxLength={2}
            />
          ) : (
            <ChipRow
              options={['mixed', 'female', 'male']}
              value={r.gender}
              onChange={patch(i, 'gender')}
              format={(g) => GENDER_LABEL[g]}
            />
          )}
        </View>
      ))}
      <Pressable
        onPress={() => onChange([...rooms, newRoom()])}
        style={f.addBtn}
        accessibilityRole="button"
      >
        <Plus size={18} color={colors.ink} />
        <Text style={[f.label, { marginBottom: 0 }]}>Add a room type</Text>
      </Pressable>
    </View>
  );
}
