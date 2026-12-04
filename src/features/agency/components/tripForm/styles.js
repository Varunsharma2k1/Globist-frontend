import { StyleSheet } from 'react-native';
import { SPACING, FONTS, RADIUS } from '../../../../theme';

/** Shared look for the trip listing form's sections. */
export function getFormStyles(colors) {
  return StyleSheet.create({
    section: {
      ...FONTS.heading,
      fontSize: 17,
      color: colors.text,
      marginTop: SPACING.lg,
      marginBottom: SPACING.xs,
    },
    label: { ...FONTS.semibold, fontSize: 14, color: colors.text, marginBottom: SPACING.sm },
    hint: { ...FONTS.body, fontSize: 12, color: colors.textMuted, marginBottom: SPACING.sm },
    two: { flexDirection: 'row', gap: SPACING.sm },
    half: { flex: 1 },
    card: {
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: colors.divider,
      borderRadius: RADIUS.md,
      padding: SPACING.md,
      marginBottom: SPACING.sm,
    },
    cardHead: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: SPACING.sm,
    },
    cardTitle: { ...FONTS.heading, fontSize: 15, color: colors.text },
    addBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: SPACING.xs,
      paddingVertical: SPACING.md,
      borderRadius: RADIUS.md,
      backgroundColor: colors.surfaceMuted,
    },
    addBtnText: { ...FONTS.semibold, fontSize: 14, color: colors.ink },
    toggleRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: SPACING.md,
      marginBottom: SPACING.md,
    },
    toggleText: { flex: 1 },
  });
}
