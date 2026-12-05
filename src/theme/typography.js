import * as Font from 'expo-font';
import { Nunito_800ExtraBold } from '@expo-google-fonts/nunito/800ExtraBold';

/**
 * Page headings ("TripTape" on Home, the big title on the tab pages) use a
 * rounded face: Nunito ExtraBold, 34. Everything else stays on the system
 * font (see FONTS in theme/index.js).
 *
 * Nunito is used on both platforms: React Native can't reach iOS's SF Pro
 * Rounded by name, and SF isn't licensed for Android. Only this one weight
 * is bundled (~130 KB).
 *
 * Use: title: { ...TYPE.hero, color: colors.ink }
 */

const HERO_FACE = 'Nunito-ExtraBold';

/** Loads the font file. Called once at launch (App.js); the splash covers it. */
let loading = null;
export function loadFonts() {
  if (!loading) {
    // On failure the headings fall back to the system font.
    loading = Font.loadAsync({ [HERO_FACE]: Nunito_800ExtraBold }).catch(() => {});
  }
  return loading;
}

export const TYPE = {
  // fontWeight stays unset: the weight is in the font file, and Android
  // would otherwise fake-bold it.
  hero: { fontFamily: HERO_FACE, fontSize: 34, lineHeight: 41 },
  // Home section titles only ("Happening now", …): the header's face, smaller.
  section: { fontFamily: HERO_FACE, fontSize: 26, lineHeight: 32, letterSpacing: -0.4 },
};
