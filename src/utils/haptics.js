import * as Haptics from 'expo-haptics';

/**
 * Small taps of feedback for fun moments (a reaction, a vote, a swipe to
 * reply). Never throws: phones without a motor just stay quiet.
 */
export const tapLight = () =>
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
export const tapMedium = () =>
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
export const tapSuccess = () =>
  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
export const tapSelect = () => Haptics.selectionAsync().catch(() => {});
