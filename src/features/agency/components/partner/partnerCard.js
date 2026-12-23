import { StyleSheet } from 'react-native';
import { RADIUS } from '../../../../theme';

/** The Profile tab's card look (same as Quick access / grouped rows). */
export function partnerCard(colors) {
  const dark = colors.mode === 'dark';
  return {
    backgroundColor: colors.surface,
    borderRadius: RADIUS.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.divider,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: dark ? 0 : 0.05,
    shadowRadius: 16,
    elevation: dark ? 0 : 1,
  };
}
