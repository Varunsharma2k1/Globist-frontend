import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { SPACING, RADIUS, FONTS, LAYOUT } from '../../../theme';

/** Shared bits of the stay booking screen (details + invoice cards). */
export function DateCell({ icon, label, day, time, styles }) {
  return (
    <View style={styles.dateCell}>
      <View style={styles.dateLabelRow}>
        {icon}
        <Text style={[styles.sectionLabel, { marginBottom: 0, marginLeft: 6 }]}>{label}</Text>
      </View>
      <Text style={styles.dateDay}>{day}</Text>
      {time ? <Text style={styles.muted}>{time}</Text> : null}
    </View>
  );
}

export function Row({ label, value, styles }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.rowValue}>{value}</Text>
    </View>
  );
}

export const Divider = ({ styles }) => <View style={styles.divider} />;

export function getStyles(colors) {
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    content: {
      padding: SPACING.lg,
      width: '100%',
      maxWidth: LAYOUT.contentMaxWidth,
      alignSelf: 'center',
    },
    hero: {
      flexDirection: 'row',
      padding: SPACING.sm + 2,
      borderRadius: RADIUS.md,
      backgroundColor: colors.surfaceMuted,
    },
    photo: {
      width: 88,
      height: 88,
      borderRadius: RADIUS.sm,
      overflow: 'hidden',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.surface,
    },
    heroCopy: { flex: 1, marginLeft: SPACING.md, justifyContent: 'center' },
    name: { ...FONTS.heading, fontSize: 17, lineHeight: 22, color: colors.ink },
    pill: {
      alignSelf: 'flex-start',
      paddingHorizontal: SPACING.sm + 2,
      paddingVertical: 3,
      borderRadius: RADIUS.pill,
      marginTop: SPACING.sm,
    },
    pillText: { ...FONTS.bold, fontSize: 12, lineHeight: 16 },
    sheet: {
      backgroundColor: colors.surface,
      borderRadius: RADIUS.md,
      padding: SPACING.lg,
      borderWidth: 1,
      borderColor: colors.divider,
      marginTop: SPACING.md,
    },
    dates: { flexDirection: 'row' },
    dateCell: { flex: 1 },
    datesDivider: { width: 1, backgroundColor: colors.divider, marginHorizontal: SPACING.md },
    dateLabelRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 4 },
    dateDay: { ...FONTS.heading, fontSize: 16, lineHeight: 21, color: colors.ink },
    addr: { flexDirection: 'row', gap: SPACING.sm },
    titleRow: { marginBottom: SPACING.md },
    brand: { ...FONTS.heading, fontSize: 18, lineHeight: 23, letterSpacing: 1, color: colors.ink },
    divider: { height: 1, backgroundColor: colors.divider, marginVertical: SPACING.md },
    sectionLabel: {
      ...FONTS.bold,
      fontSize: 12,
      lineHeight: 16,
      letterSpacing: 0.8,
      color: colors.textMuted,
      marginBottom: SPACING.xs,
    },
    strong: { ...FONTS.heading, fontSize: 14, lineHeight: 19, color: colors.ink },
    body: { ...FONTS.body, fontSize: 14, lineHeight: 20, color: colors.text },
    muted: { ...FONTS.body, fontSize: 13, lineHeight: 18, color: colors.textMuted, marginTop: 2 },
    row: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      paddingVertical: 4,
      gap: SPACING.md,
    },
    rowLabel: { ...FONTS.body, fontSize: 14, lineHeight: 19, color: colors.textMuted },
    rowValue: {
      ...FONTS.semibold,
      fontSize: 14,
      lineHeight: 19,
      color: colors.ink,
      flexShrink: 1,
      textAlign: 'right',
    },
    totalRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginTop: SPACING.sm,
      paddingTop: SPACING.sm,
      borderTopWidth: 1,
      borderTopColor: colors.divider,
    },
    totalLabel: { ...FONTS.heading, fontSize: 18, lineHeight: 23, color: colors.ink },
  });
}

