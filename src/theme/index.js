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
  // My Trips boarding passes: printed paper in both themes (cream for
  // upcoming, a greyer "used" paper for past trips), with dark ink.
  ticket: {
    // Dark theme paper: muted warm sand (far from white) so it's easy on the eyes.
    cream: '#D3C8B3',
    used: '#C2B9A8',
    edge: '#BCB09A',
    ink: '#15171B',
    inkMuted: '#5E5A52',
    dash: '#A39883',
    pill: '#15171B',
    pillText: '#7CC0FF',
    accent: '#1C6FD1',
    star: '#F2A900',
    starEmpty: '#B3A994',
    stampDone: '#178A63',
    stampCancel: '#C8413A',
    warning: '#B86E00',
    pillWarning: '#F5A524',
    // Light theme: warm ivory pass (not pure white), sand edge, deeper tear-off stub.
    lightPaper: '#F6EFE2',
    lightEdge: '#E6DCC8',
    lightDash: '#D4C8B1',
    lightStub: '#EEE5D3',
  },
  // Home: deep-blue feature cards (same in both themes), their pills and tags.
  feature: {
    card: '#15365A',
    text: '#FFFFFF',
    muted: 'rgba(255, 255, 255, 0.74)',
    line: 'rgba(255, 255, 255, 0.55)',
    mapTag: '#EE8A65',
    live: '#5BE49B',
    onPhoto: 'rgba(12, 10, 20, 0.55)', // pills over photos
    scrim: 'rgba(10, 6, 18, 0.86)', // bottom of photo cards
    button: '#FFFFFF',
    buttonText: '#0E2238',
    placeholder: '#2B3A4F',
  },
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
// a deep plum (softer on the eyes than black) is the primary (text, buttons,
// icons, filled chips), and the brand gold is the only accent, used sparingly. Colour comes from the travel photos and tapes.
export const LIGHT_COLORS = {
  ...SHARED,
  mode: 'light',
  background: '#FFFFFF',
  surface: '#FFFFFF',
  surfaceMuted: '#F2F2F7', // iOS systemGray6
  text: 'rgba(38, 26, 52, 0.88)', // near-black with a plum tint
  textMuted: 'rgba(60, 60, 67, 0.6)', // iOS secondaryLabel
  ink: '#3B2E4F', // deep plum: primary text, icons and filled capsules (chips, tabs, buttons)
  heading: '#4A3D5E', // page and section titles: a lighter plum-black
  inkContrast: '#FFFFFF', // text/icon color to use on top of an `ink`-filled surface
  link: '#0064E0', // links in bios (blue, like Instagram's)
  accent: '#B8955A',
  accentSoft: 'rgba(184, 149, 90, 0.12)',
  accentFill: 'rgba(184, 149, 90, 0.28)', // your pick's bar in plan polls
  divider: 'rgba(60, 60, 67, 0.12)',
  // Quiet sections ("Did you know?" cards, Home's Book switch).
  home: {
    quiet: '#F4F5F7',
    chipBg: '#FFFFFF',
    chipBorder: '#E1E3E8',
    fact: '#2A2236',
    question: 'rgba(38, 26, 52, 0.78)',
    place: '#7D828A',
    faint: '#8A8F98',
    faintest: '#A0A5AD',
    pctIdle: '#8A8F98',
    dot: '#D5D8DD',
    dotActive: '#3B2E4F',
  },
  // My plans: the trip trail (Idea -> Places -> Vote -> Book -> Go) and chat badges.
  plans: {
    stageIdea: '#A0A5AD',
    stagePlaces: '#2563B5',
    stageVote: '#B8955A',
    stageBook: '#C27A12',
    stageGo: '#1D9E75',
    ringTrack: '#E6E8EC',
    trailDot: '#D5D8DD',
    unreadBg: '#B8955A',
    unreadText: '#FFFFFF',
    pillBg: 'rgba(184, 149, 90, 0.14)',
    pillText: '#8A6A35',
    liveDot: '#B8955A',
    bannerBg: '#F7F3EA',
    bannerBorder: 'rgba(184, 149, 90, 0.35)',
    typing: '#1D9E75',
    nudgeBg: '#F4F5F7',
    offlineBg: '#3B2E4F',
    offlineText: '#FFFFFF',
  },
  // Icon chips on Home's action tiles.
  tint: {
    purple: { bg: '#ECE7FB', fg: '#5B3FC4' },
    blue: { bg: '#E3EEFB', fg: '#2563B5' },
    green: { bg: '#DFF3EA', fg: '#167A52' },
    amber: { bg: '#FBEFD6', fg: '#94600C' },
  },
};

export const DARK_COLORS = {
  ...SHARED,
  mode: 'dark',
  background: '#000000',
  surface: '#1C1C1E',
  // Cards, chips and boxes on black: a quiet lift, not a grey slab (was #2C2C2E).
  surfaceMuted: '#151517',
  text: 'rgba(255, 255, 255, 0.9)',
  textMuted: 'rgba(235, 235, 245, 0.6)',
  ink: '#FFFFFF', // inverted in dark mode (light-on-dark)
  heading: '#FFFFFF',
  inkContrast: '#000000',
  link: '#4DA3FF', // links in bios: a lighter blue that reads on black
  accent: '#CDAE77',
  accentSoft: 'rgba(205, 174, 119, 0.14)',
  accentFill: 'rgba(205, 174, 119, 0.3)',
  divider: 'rgba(235, 235, 245, 0.12)',
  home: {
    quiet: '#121418',
    chipBg: '#0F1114',
    chipBorder: '#2A2D33',
    fact: '#F2F3F5',
    question: '#C9CDD2',
    place: '#7D828A',
    faint: '#6B7078',
    faintest: '#5C6168',
    pctIdle: '#9CA2AB',
    dot: '#33373D',
    dotActive: '#FFFFFF',
  },
  plans: {
    stageIdea: '#6B7078',
    stagePlaces: '#7FB2FF',
    stageVote: '#CDAE77',
    stageBook: '#F2B84B',
    stageGo: '#5BD6A0',
    ringTrack: '#2A2D33',
    trailDot: '#33373D',
    unreadBg: '#CDAE77',
    unreadText: '#000000',
    pillBg: 'rgba(205, 174, 119, 0.16)',
    pillText: '#CDAE77',
    liveDot: '#CDAE77',
    bannerBg: '#14120D',
    bannerBorder: 'rgba(205, 174, 119, 0.3)',
    typing: '#5BD6A0',
    nudgeBg: '#121418',
    offlineBg: '#2C2C2E',
    offlineText: '#FFFFFF',
  },
  tint: {
    purple: { bg: '#2A2140', fg: '#B9A5FF' },
    blue: { bg: '#172A44', fg: '#7FB2FF' },
    green: { bg: '#13302A', fg: '#5BD6A0' },
    amber: { bg: '#33270F', fg: '#F2B84B' },
  },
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
  // My Trips ticket dates only (between title and display).
  ticketDate: 17,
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
  heavy: systemFace('800'), // Home card titles and buttons
  black: systemFace('900'),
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
  h1: { ...FONTS.display, ...type(FONT_SIZE.display), color: colors.heading },
  h2: { ...FONTS.display, ...type(FONT_SIZE.display), color: colors.heading },
  h3: { ...FONTS.semibold, ...type(FONT_SIZE.title), color: colors.heading },
  body: { ...FONTS.body, ...type(FONT_SIZE.body), color: colors.text },
  caption: { ...FONTS.body, ...type(FONT_SIZE.caption), color: colors.textMuted },
  button: { ...FONTS.semibold, fontSize: FONT_SIZE.body, color: colors.inkContrast },
});

export const SHADOW = buildShadow(LIGHT_COLORS);
export const TYPOGRAPHY = buildTypography(LIGHT_COLORS);
