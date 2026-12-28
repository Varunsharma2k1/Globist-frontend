import { Linking, Alert } from 'react-native';

/** "47h left" / "35 min left" until an unpaid request lets its seats go. */
export function holdLeft(until, now = Date.now()) {
  const ms = new Date(until).getTime() - now;
  if (!until || Number.isNaN(ms) || ms <= 0) return '';
  const h = Math.floor(ms / 3600000);
  return h >= 1 ? `${h}h left` : `${Math.max(1, Math.round(ms / 60000))} min left`;
}

/**
 * Opens a wa.me link: WhatsApp if installed, else the browser (wa.me is a web
 * page too). The number is inside the link the server made; never shown.
 */
export const openWhatsapp = async (url) => {
  try {
    await Linking.openURL(url);
  } catch {
    Alert.alert('WhatsApp', 'Could not open WhatsApp. Is it installed on this phone?');
  }
};
