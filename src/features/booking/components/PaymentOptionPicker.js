import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { useTheme } from '../../../hooks/useTheme';
import { SPACING, FONTS, RADIUS } from '../../../theme';

const inr = (paise) => `₹${Math.round(paise / 100).toLocaleString('en-IN')}`;
const day = (iso) =>
  iso ? new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) : '';

/**
 * "Pay in full" or "Pay part now" on the booking page, from the server's
 * quote (`terms`, amounts in paise). Part payment shows only when the
 * server offers it for this date and group.
 */
export default function PaymentOptionPicker({ terms, value, onChange }) {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  if (!terms) return null;
  const options = [{ key: 'full', title: 'Pay in full', sub: `${inr(terms.full)} now` }];
  if (terms.options?.includes('minimum')) {
    options.push({
      key: 'minimum',
      title: 'Pay part now',
      sub: `${inr(terms.minimum)} now · ${inr(terms.full - terms.minimum)} by ${day(terms.balanceDueAt)}`,
    });
  }

  return (
    <View style={styles.wrap} accessibilityRole="radiogroup">
      <Text style={styles.heading}>How you’ll pay</Text>
      {options.map((o) => {
        const on = value === o.key;
        return (
          <Pressable
            key={o.key}
            onPress={() => onChange(o.key)}
            accessibilityRole="radio"
            accessibilityState={{ checked: on }}
            accessibilityLabel={`${o.title}, ${o.sub}`}
            style={[styles.row, on && styles.rowOn]}
          >
            <View style={[styles.dot, on && styles.dotOn]}>
              {on ? <View style={styles.dotInner} /> : null}
            </View>
            <View style={styles.copy}>
              <Text style={styles.title}>{o.title}</Text>
              <Text style={styles.sub}>{o.sub}</Text>
            </View>
          </Pressable>
        );
      })}
      {options.length === 1 && terms.daysToDeparture !== undefined ? (
        <Text style={styles.note}>This departure is paid in full when booking.</Text>
      ) : null}
    </View>
  );
}

function getStyles(colors) {
  return StyleSheet.create({
    wrap: { marginBottom: SPACING.md },
    heading: {
      ...FONTS.bold,
      fontSize: 14,
      lineHeight: 19,
      color: colors.ink,
      marginBottom: SPACING.xs,
    },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: SPACING.sm,
      padding: SPACING.sm + 4,
      borderRadius: RADIUS.md,
      borderWidth: 1,
      borderColor: colors.divider,
      marginTop: SPACING.xs,
    },
    rowOn: { borderColor: colors.ink, borderWidth: 1.5 },
    dot: {
      width: 18,
      height: 18,
      borderRadius: 9,
      borderWidth: 1.5,
      borderColor: colors.textMuted,
      justifyContent: 'center',
      alignItems: 'center',
    },
    dotOn: { borderColor: colors.ink },
    dotInner: { width: 9, height: 9, borderRadius: 4.5, backgroundColor: colors.ink },
    copy: { flex: 1 },
    title: { ...FONTS.semibold, fontSize: 14, lineHeight: 19, color: colors.ink },
    sub: { ...FONTS.body, fontSize: 12, lineHeight: 16, color: colors.textMuted, marginTop: 2 },
    note: {
      ...FONTS.body,
      fontSize: 12,
      lineHeight: 16,
      color: colors.textMuted,
      marginTop: SPACING.xs,
    },
  });
}
