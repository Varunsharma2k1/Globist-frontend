import { Platform } from 'react-native';
import { type } from './apple';

export * from './apple';

// Two full palettes, same shape, so any screen can switch between them by
// swapping which object it reads from (via useTheme()) without touching
// layout code. Semantic/content tokens (pastel category colors, reelTone)
// are intentionally shared across both — those represent trip categories,
// not light/dark UI chrome.
const SHARED = {
  white: '#FFFFFF',
  black: '#000000',
  success: '#1D9E75',
  successBg: 'rgba(29, 158, 117, 0.12)',
  error: '#E24B4A',
  errorBg: 'rgba(226, 75, 74, 0.12)',
  verified: '#1D9BF0', // blue tick for verified agencies
  pastel: {
    mountain: { bg: '#E9E9EE', fg: '#3A3A3C' },
    beach: { bg: '#DBE6F2', fg: '#2F4D6E' },
    desert: { bg: '#F8E6C2', fg: '#7A5A1E' },
    luxury: { bg: '#F0EAE0', fg: '#6B5A3E' },
    peach: { bg: '#FBE9DD', fg: '#8A4A26' },
  },
  reelTone: {
    mountain: '#1C1C1E',
    beach: '#141F2B',
    desert: '#2B2013',
    luxury: '#211C16',
    default: '#161311',
  },
};

// Apple-style neutral system: white and iOS system grays carry the UI,
// near-black is the primary (text, buttons, icons), and the brand gold is the
// only accent, used sparingly. Colour comes from the travel photos and tapes.
export const LIGHT_COLORS = {
  ...SHARED,
  mode: 'light',
  background: '#FFFFFF',
  surface: '#FFFFFF',
  surfaceMuted: '#F2F2F7', // iOS systemGray6
  text: 'rgba(0, 0, 0, 0.85)',
  textMuted: 'rgba(60, 60, 67, 0.6)', // iOS secondaryLabel
  ink: '#1C1C1E',
  inkContrast: '#FFFFFF', // text/icon color to use on top of an `ink`-filled surface
  accent: '#B8955A',
  accentSoft: 'rgba(184, 149, 90, 0.12)',
  divider: 'rgba(60, 60, 67, 0.12)',
};

export const DARK_COLORS = {
  ...SHARED,
  mode: 'dark',
  background: '#000000',
  surface: '#1C1C1E',
  surfaceMuted: '#2C2C2E',
  text: 'rgba(255, 255, 255, 0.9)',
  textMuted: 'rgba(235, 235, 245, 0.6)',
  ink: '#FFFFFF', // inverted in dark mode (light-on-dark)
  inkContrast: '#000000',
  accent: '#CDAE77',
  accentSoft: 'rgba(205, 174, 119, 0.14)',
  divider: 'rgba(235, 235, 245, 0.12)',
};

// Back-compat static export — anything importing COLORS directly (instead
// of via useTheme()) keeps working and renders in the light palette.
export const COLORS = LIGHT_COLORS;

// 8-point grid. Related things sit closer; groups are ~2× further apart.
export const SPACING = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

export const RADIUS = {
  sm: 8,
  md: 16,
  lg: 24,
  pill: 999,
};

// The ONLY four font sizes in the app (caption / body / title / display).
export const FONT_SIZE = {
  caption: 12,
  body: 14,
  title: 18,
  display: 28,
};

// Typeface: the platform system font (SF Pro on iOS, Roboto on Android),
// as Apple recommends. Each token is a style fragment — spread it:
//   { ...FONTS.heading, fontSize: 16 }
// System fonts carry every weight natively on both platforms, so the weight
// lives in the token (no custom font files needed).
// SF applies size-specific tracking by itself; see theme/apple.js for
// line heights (`leading`) and the Android tracking fallback.
const systemFace = (fontWeight) => ({
  fontFamily: Platform.select({ ios: 'System', android: 'sans-serif', default: 'System' }),
  fontWeight,
});
export const FONTS = {
  display: systemFace('700'), // large titles (h1/h2)
  heading: systemFace('600'), // emphasis: buttons, numbers, card titles
  bold: systemFace('600'),
  semibold: systemFace('600'),
  body: systemFace('400'),
  light: systemFace('400'),
  mono: {
    fontFamily: Platform.select({ ios: 'Menlo', android: 'monospace', default: 'monospace' }),
  },
};

export const LAYOUT = {
  contentMaxWidth: 520,
};

// Given a palette (LIGHT_COLORS or DARK_COLORS), builds the SHADOW/TYPOGRAPHY
// tokens that bake in colors. Call via useTheme() to get theme-aware
// versions; the static SHADOW/TYPOGRAPHY exports below remain as light-mode
// fallbacks for any call site not yet using the hook.
// Soft, wide, very light shadow.
export const buildShadow = (colors) => ({
  shadowColor: colors.mode === 'dark' ? '#000000' : colors.ink,
  shadowOffset: { width: 0, height: 8 },
  shadowOpacity: colors.mode === 'dark' ? 0.3 : 0.06,
  shadowRadius: 24,
  elevation: 2,
});

export const buildTypography = (colors) => ({
  h1: { ...FONTS.display, ...type(FONT_SIZE.display), color: colors.ink },
  h2: { ...FONTS.display, ...type(FONT_SIZE.display), color: colors.ink },
  h3: { ...FONTS.semibold, ...type(FONT_SIZE.title), color: colors.ink },
  body: { ...FONTS.body, ...type(FONT_SIZE.body), color: colors.text },
  caption: { ...FONTS.body, ...type(FONT_SIZE.caption), color: colors.textMuted },
  button: { ...FONTS.semibold, fontSize: FONT_SIZE.body, color: colors.inkContrast },
});

export const SHADOW = buildShadow(LIGHT_COLORS);
export const TYPOGRAPHY = buildTypography(LIGHT_COLORS);
