import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '../../../hooks/useTheme';
import { SPACING, FONTS } from '../../../theme';
import { stepLabel, stepWhen } from '../utils/stayPolicy';

/**
 * "Cancellation policy" on a stay's page, before booking: the host's policy
 * and, for the picked dates, the exact days ("Cancel by Fri 2 Jan → Full refund").
 */
export default function StayPolicyNote({ cancellation }) {
  const { colors } = useTheme();
  if (!cancellation) return null;
  return (
    <>
      <Text style={[styles.section, { color: colors.heading }]}>
        {`Cancellation policy · ${cancellation.label}`}
      </Text>
      <Text style={[styles.body, { color: colors.text }]}>{cancellation.summary}</Text>
      {cancellation.schedule?.length ? (
        <View style={styles.steps}>
          {cancellation.schedule.map((s) => (
            <View key={s.until} style={styles.step}>
              <Text style={[styles.when, { color: colors.textMuted }]}>{stepWhen(s.until)}</Text>
              <Text
                style={[
                  styles.what,
                  {
                    color:
                      s.percent >= 100 ? colors.success : s.percent ? colors.text : colors.error,
                  },
                ]}
              >
                {stepLabel(s.percent)}
              </Text>
            </View>
          ))}
        </View>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  section: { ...FONTS.heading, fontSize: 18, marginTop: SPACING.lg, marginBottom: SPACING.sm },
  body: { ...FONTS.body, fontSize: 15, lineHeight: 22 },
  steps: { marginTop: SPACING.sm },
  step: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4 },
  when: { ...FONTS.body, fontSize: 14 },
  what: { ...FONTS.semibold, fontSize: 14 },
});
