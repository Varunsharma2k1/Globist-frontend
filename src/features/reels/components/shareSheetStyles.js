import { StyleSheet } from 'react-native';
import { SPACING, FONTS } from '../../../theme';

/** Styles for ReelShareSheet (kept here so the sheet itself stays short). */
export const AVATAR = 62; // smaller than the cell, so faces have room between them
export const SEND_BLUE = '#4F5BF5'; // Instagram's send-sheet indigo (button + ticks)

export function getStyles(colors) {
  return StyleSheet.create({
    // The whole screen (drawn by the PortalHost), sheet at its bottom.
    root: { ...StyleSheet.absoluteFill, justifyContent: 'flex-end' },
    backdrop: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(0,0,0,0.45)' },
    fill: { flex: 1 },
    sheet: {
      borderTopLeftRadius: 20,
      borderTopRightRadius: 20,
      backgroundColor: colors.surface,
      overflow: 'hidden',
    },
    grabber: {
      alignSelf: 'center',
      width: 36,
      height: 4,
      borderRadius: 2,
      backgroundColor: colors.divider,
      marginTop: SPACING.sm,
      marginBottom: SPACING.md,
    },
    searchBox: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: SPACING.sm,
      marginHorizontal: SPACING.md,
      paddingHorizontal: SPACING.md - 4,
      height: 46,
      borderRadius: 12,
      backgroundColor: colors.surfaceMuted,
    },
    searchInput: { flex: 1, ...FONTS.body, fontSize: 16, color: colors.text, paddingVertical: 0 },
    list: { flex: 1 },
    grid: { paddingHorizontal: SPACING.md, paddingTop: SPACING.md + 4, paddingBottom: SPACING.lg },
    // The grid: rows of 3 that wrap. Each face sits in a third of the width
    // (gridCell, the animated box), and the cell inside fills it.
    gridWrap: { flexDirection: 'row', flexWrap: 'wrap' },
    gridCell: { width: '33.333%' },
    cell: { alignItems: 'center', marginBottom: SPACING.lg + 2, paddingHorizontal: 6 },
    groupAvatar: {
      width: AVATAR,
      height: AVATAR,
      borderRadius: AVATAR / 2,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.surfaceMuted,
    },
    tick: {
      position: 'absolute',
      right: 0,
      bottom: 0,
      width: 24,
      height: 24,
      borderRadius: 12,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: SEND_BLUE,
      borderWidth: 2,
      borderColor: colors.surface,
    },
    name: {
      marginTop: SPACING.sm,
      textAlign: 'center',
      ...FONTS.body,
      fontSize: 13,
      lineHeight: 17,
      color: colors.text,
    },
    center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: SPACING.lg },
    empty: {
      textAlign: 'center',
      ...FONTS.body,
      fontSize: 14,
      lineHeight: 20,
      color: colors.textMuted,
    },
    bottom: {
      paddingTop: SPACING.md,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: colors.divider,
      backgroundColor: colors.surface,
    },
    composeArea: { paddingHorizontal: SPACING.md, gap: 4 },
    // Instagram-style: a plain text line (no box) above a full-width Send.
    noteInput: {
      height: 46,
      paddingHorizontal: 4,
      ...FONTS.body,
      fontSize: 16,
      color: colors.text,
    },
    sendBtn: {
      height: 46,
      borderRadius: 12,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: SEND_BLUE,
    },
    sendText: { ...FONTS.semibold, fontSize: 15, color: '#FFFFFF' },
  });
}
