import { useCallback, useRef, useState } from 'react';
import { Linking, Platform, Share } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useAuth } from './useAuth';
import { shareItem } from '../api/chat';
import { appLink } from '../config';

const rupees = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;

/** The text for WhatsApp, Messages, Copy link… */
function shareText(kind, item) {
  // triptape://… in the real app, triptape-staging://… in the Test app.
  const link = appLink(`${kind === 'trip' ? 'trips' : 'stays'}/${item._id}`);
  if (kind === 'trip') {
    // `duration` is 7 from the server, "7 Days" once normalised for screens.
    const d = item.duration;
    const days = d ? ` · ${typeof d === 'number' ? `${d} days` : String(d).toLowerCase()}` : '';
    const by = item.agency?.name ? ` by ${item.agency.name}` : '';
    const from = item.price || item.pricePerPerson;
    const price = from ? ` · ${rupees(from)}/person` : '';
    return `${item.name || item.title}${days}${by}${price}\nOn TripTape: ${link}`;
  }
  const where = item.location ? ` · ${item.location}` : '';
  const price = item.startingPrice ? ` · from ${rupees(item.startingPrice)}/night` : '';
  return `${item.name}${where}${price}\nOn TripTape: ${link}`;
}

/**
 * Share a trip or a stay, like a tape: the share button opens the "send to"
 * sheet (chats, group plan chats, people you follow) with the apps row
 * (WhatsApp, Instagram, Copy link…) under it.
 *
 *   const share = useListingShare('trip', trip);
 *   <Button onPress={share.open} />
 *   <ReelShareSheet visible={share.visible} send={share.send}
 *     onClose={share.close} onSent={share.onSent} onApp={share.openApp} />
 *   <ShareToast toast={share.toast} />
 *
 * Guests go to sign in first (sending in-app needs an account).
 * @param {'trip'|'stay'} kind
 * @param {object|null} item  the trip or stay (needs `_id` and `name`)
 */
export function useListingShare(kind, item) {
  const navigation = useNavigation();
  const { user } = useAuth();
  const [visible, setVisible] = useState(false);
  const [toast, setToast] = useState(null);
  const busy = useRef(false);
  const signedIn = Boolean(user && !user.isGuest);
  const id = item?._id;

  const showToast = useCallback((text) => setToast({ text, id: Date.now() }), []);

  const shareExternally = useCallback(async () => {
    if (!item || busy.current) return; // ignore extra taps while it opens
    busy.current = true;
    try {
      await Share.share({ title: item.name || item.title, message: shareText(kind, item) });
    } catch {
      // cancelled or not available: nothing to do
    } finally {
      busy.current = false;
    }
  }, [kind, item]);

  const openApp = useCallback(
    async (key) => {
      if (!item) return;
      const text = shareText(kind, item);
      const enc = encodeURIComponent(text);
      const subject = encodeURIComponent(item.name || item.title || 'TripTape');
      const tryOpen = async (urls) => {
        for (const url of urls) {
          try {
            await Linking.openURL(url);
            return;
          } catch {
            // that app isn't installed: try the next
          }
        }
        shareExternally();
      };
      switch (key) {
        case 'whatsapp':
          return tryOpen([`whatsapp://send?text=${enc}`]);
        case 'instagram':
          return tryOpen([`instagram://sharesheet?text=${enc}`]);
        case 'telegram':
          return tryOpen([`tg://msg?text=${enc}`]);
        case 'messages':
          return tryOpen([Platform.OS === 'ios' ? `sms:&body=${enc}` : `sms:?body=${enc}`]);
        case 'gmail':
          return tryOpen([
            ...(Platform.OS === 'ios' ? [`googlegmail://co?subject=${subject}&body=${enc}`] : []),
            `mailto:?subject=${subject}&body=${enc}`,
          ]);
        case 'copy':
          try {
            // Loaded only when used: older builds without it fall back to the share menu.
            const Clipboard = require('expo-clipboard');
            await Clipboard.setStringAsync(text);
            showToast('Copied');
          } catch {
            shareExternally();
          }
          return undefined;
        default:
          return shareExternally();
      }
    },
    [kind, item, shareExternally, showToast]
  );

  const open = useCallback(() => {
    if (!id) return;
    if (!signedIn) {
      navigation.navigate('Auth');
      return;
    }
    setVisible(true);
  }, [id, signedIn, navigation]);

  const send = useCallback((payload) => shareItem(kind, id, payload), [kind, id]);

  return {
    open,
    visible,
    close: useCallback(() => setVisible(false), []),
    send,
    onSent: useCallback(() => showToast('Sent'), [showToast]),
    openApp,
    toast,
  };
}

export default useListingShare;
