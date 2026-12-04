import React from 'react';
import { View, Text } from 'react-native';
import Input from '../../../../components/Input';
import ChipRow from '../ChipRow';
import { useTheme } from '../../../../hooks/useTheme';
import { OCCUPANCY_LABELS, OCCUPANCY_HINTS } from '../../../../data/occupancy';
import { OCCUPANCIES, GST_RATES } from '../../utils/portal';
import { getFormStyles } from './styles';

const digits = (v) => v.replace(/[^0-9]/g, '');

/**
 * Price per person by room sharing (leave a type blank if you don't offer
 * it), the "was" price shown struck through, and GST charged on top.
 * Without any sharing prices, a single starting price is used.
 */
export default function PricingEditor({ form, set }) {
  const { colors } = useTheme();
  const styles = getFormStyles(colors);
  const setShare = (occ) => (v) => set('sharing')({ ...form.sharing, [occ]: digits(v) });
  const anySharing = OCCUPANCIES.some((o) => form.sharing[o]);

  return (
    <View>
      <Text style={styles.section}>Pricing</Text>
      <Text style={styles.hint}>
        Per person by room sharing. Leave blank what you don’t offer; the cheapest becomes your
        “starting from” price.
      </Text>
      <View style={styles.two}>
        {OCCUPANCIES.slice(0, 2).map((o) => (
          <Input
            key={o}
            label={`${OCCUPANCY_LABELS[o]} (₹)`}
            placeholder={OCCUPANCY_HINTS[o]}
            value={form.sharing[o]}
            onChangeText={setShare(o)}
            keyboardType="number-pad"
            maxLength={7}
            style={styles.half}
          />
        ))}
      </View>
      <View style={styles.two}>
        {OCCUPANCIES.slice(2).map((o) => (
          <Input
            key={o}
            label={`${OCCUPANCY_LABELS[o]} (₹)`}
            placeholder={OCCUPANCY_HINTS[o]}
            value={form.sharing[o]}
            onChangeText={setShare(o)}
            keyboardType="number-pad"
            maxLength={7}
            style={styles.half}
          />
        ))}
      </View>
      <View style={styles.two}>
        {anySharing ? null : (
          <Input
            label="Price / person (₹) *"
            value={form.pricePerPerson}
            onChangeText={(v) => set('pricePerPerson')(digits(v))}
            keyboardType="number-pad"
            maxLength={7}
            style={styles.half}
          />
        )}
        <Input
          label="Original price (₹)"
          placeholder="Shown struck out"
          value={form.originalPrice}
          onChangeText={(v) => set('originalPrice')(digits(v))}
          keyboardType="number-pad"
          maxLength={7}
          style={styles.half}
        />
      </View>
      <Text style={styles.label}>GST charged extra</Text>
      <ChipRow
        options={GST_RATES}
        value={form.gstPercent}
        onChange={set('gstPercent')}
        format={(r) => (r ? `${r}%` : 'None / included')}
      />
    </View>
  );
}
