// Profile tokens now live in the shared theme (src/theme/apple.js); these
// aliases keep the Profile files' imports working.
import { MATERIAL, TYPE } from '../../../theme/apple';

export const PROFILE_MATERIAL = {
  headerBlurIntensity: MATERIAL.chromeBlurIntensity,
  headerTintLight: MATERIAL.chromeTintLight,
  headerTintDark: MATERIAL.chromeTintDark,
  headerSolidAlpha: MATERIAL.chromeSolidAlpha,
  headerHairlineFadeDistance: MATERIAL.hairlineFadeDistance,
};
export const PROFILE_TYPE = TYPE;
export { useReducedMotion, useReducedTransparency } from '../../../theme/apple';
