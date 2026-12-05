import { FONTS } from '../../../../theme';

/** Home's spacing and plain-font type scale (spec: 20 side padding, 40 between sections). */
export const PAD = 20;
export const SECTION_GAP = 40;
export const GAP = 12;
export const TITLE_SCALE = 1.3; // maxFontSizeMultiplier on titles

export const T = {
  subtitle: { ...FONTS.semibold, fontSize: 14, lineHeight: 20 },
  bigTitle: { ...FONTS.display, fontSize: 18, lineHeight: 23 },
  tileTitle: { ...FONTS.semibold, fontSize: 15, lineHeight: 20 },
  tileSub: { ...FONTS.body, fontSize: 12, lineHeight: 16 },
  eventTitle: { ...FONTS.semibold, fontSize: 16, lineHeight: 21 },
  meta: { ...FONTS.body, fontSize: 13, lineHeight: 18 },
  tag: { ...FONTS.display, fontSize: 10.5, lineHeight: 14, letterSpacing: 0.9 },
  button: { ...FONTS.semibold, fontSize: 14, lineHeight: 20 },
};
