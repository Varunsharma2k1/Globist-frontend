import React from 'react';
import { Text } from 'react-native';
import ChipRow from '../../agency/components/ChipRow';
import { useTheme } from '../../../hooks/useTheme';
import { getFormStyles } from '../../agency/components/tripForm/styles';
import { POLICY_OPTIONS, DEFAULT_POLICY, policyOption } from '../utils/stayPolicy';
import { FONTS, SPACING } from '../../../theme';

/** Host editor: how much guests get back if they cancel. Existing bookings keep the policy they booked under. */
export default function PolicyPicker({ value, onChange }) {
  const { colors } = useTheme();
  const f = getFormStyles(colors);
  const picked = value || DEFAULT_POLICY;
  return (
    <>
      <Text style={f.label}>Cancellation policy</Text>
      <ChipRow
        options={POLICY_OPTIONS.map((p) => p.key)}
        value={picked}
        onChange={onChange}
        format={(k) => policyOption(k).label}
      />
      <Text
        style={{
          ...FONTS.body,
          fontSize: 13,
          lineHeight: 18,
          color: colors.textMuted,
          marginTop: SPACING.xs,
          marginBottom: SPACING.sm,
        }}
      >
        {`${policyOption(picked).summary} If you cancel, the guest always gets everything back. Changes apply to new bookings only.`}
      </Text>
    </>
  );
}
