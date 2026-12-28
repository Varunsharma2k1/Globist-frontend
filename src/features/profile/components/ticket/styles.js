import { StyleSheet } from 'react-native';
import { FONTS, FONT_SIZE, SPACING, RADIUS, buildShadow } from '../../../../theme';

/** Notch diameter: the half-circles cut into both edges at the perforation. */
export const NOTCH = SPACING.lg;
export const PHOTO = SPACING.xxl + SPACING.sm; // 56
export const TITLE_SCALE = 1.3;
/** Light-mode ticket outline width. */
export const OUTLINE = 1;

/**
 * Colours for one ticket. Dark mode: printed paper (cream when upcoming,
 * greyer "used" paper for past trips). Light mode: warm ivory paper with a
 * thin sand edge, a soft shadow and a tinted tear-off stub.
 */
export function ticketPalette(kind, colors) {
  const t = colors.ticket;
  if (colors.mode !== 'dark') {
    return {
      bg: t.lightPaper,
      stub: t.lightStub,
      border: t.lightEdge,
      borderWidth: OUTLINE,
      text: t.ink,
      muted: t.inkMuted,
      dash: t.lightDash,
      shadow: buildShadow(colors),
    };
  }
  return {
    bg: kind === 'upcoming' ? t.cream : t.used,
    stub: kind === 'upcoming' ? t.cream : t.used,
    border: 'transparent',
    borderWidth: 0,
    text: t.ink,
    muted: t.inkMuted,
    dash: t.dash,
    shadow: null,
  };
}

export const T = StyleSheet.create({
  label: { ...FONTS.semibold, fontSize: FONT_SIZE.caption - 1, letterSpacing: 0.6 },
  title: { ...FONTS.heading, fontSize: FONT_SIZE.body + 1, lineHeight: FONT_SIZE.body + 6 },
  date: { ...FONTS.heading, fontSize: FONT_SIZE.ticketDate, letterSpacing: -0.2 },
  value: { ...FONTS.heading, fontSize: FONT_SIZE.body },
  meta: { ...FONTS.body, fontSize: FONT_SIZE.caption },
  pill: { ...FONTS.semibold, fontSize: FONT_SIZE.caption - 2, letterSpacing: 0.6 },
  link: { ...FONTS.semibold, fontSize: FONT_SIZE.caption },
});

export const S = StyleSheet.create({
  card: { borderRadius: RADIUS.lg },
  pad: { paddingHorizontal: SPACING.md + 2 },
});
