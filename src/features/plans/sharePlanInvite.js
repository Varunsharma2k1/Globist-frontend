import { Linking, Share } from 'react-native';
import { createPlanInvite } from '../../api/plans';

/** Makes an invite link and opens WhatsApp (if installed) or the share sheet. */
export async function sharePlanInvite(planId, title) {
  const inv = await createPlanInvite(planId);
  const link = inv.webUrl || inv.appUrl;
  const message = `Plan “${title}” with me on TripTape: shortlist trips, vote and decide together.\n${link}`;
  const wa = `whatsapp://send?text=${encodeURIComponent(message)}`;
  if (await Linking.canOpenURL(wa).catch(() => false)) return Linking.openURL(wa);
  return Share.share({ message });
}
