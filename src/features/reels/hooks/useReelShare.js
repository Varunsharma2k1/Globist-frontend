import { useCallback, useEffect, useRef, useState } from 'react';
import { Linking, Platform, Share } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useReelEngagement } from '../context/ReelEngagementContext';
import { buildShareMessage } from '../utils/reelFormat';
import { getReelLink } from '../../../api/reels';

// reelId → its share link, kept for the app session (links never change).
const linkCache = new Map();

/**
 * Sharing one tape. The share button opens our "send to" sheet
 * (ReelShareSheet): friends and chats on top, apps (WhatsApp, Instagram,
 * Copy link, Gmail…) in a row at the bottom.
 *
 *   handleShare      → open the sheet (guests are sent to sign in)
 *   sheetVisible     → is the sheet open?
 *   closeSheet       → close it
 *   onSentInApp(n)   → the sheet sent the tape to n chats: count + "Sent" toast
 *   openApp(key)     → share outside: whatsapp | instagram | copy | gmail |
 *                      messages | telegram | more
 *   toast            → { text, id } for <ShareToast>, or null
 *
 * Tapes not saved on the server (Post Tape preview: no `_id`, or `isLocal`)
 * can't be sent in-app, so the share button opens the phone's menu instead.
 */
export function useReelShare(reel) {
  const engagement = useReelEngagement();
  const navigation = useNavigation();
  const [localShares, setLocalShares] = useState(0);
  const [sheetVisible, setSheetVisible] = useState(false);
  const [link, setLink] = useState(null); // the tape's public link, once loaded
  const [toast, setToast] = useState(null);
  const sharingRef = useRef(false);
  const reelId = reel._id;
  const shared = Boolean(engagement && reelId);
  const canSendInApp = shared && !reel.isLocal;

  const shares = (reel.shares || 0) + (shared ? engagement.sharesById[reelId] || 0 : localShares);

  const countShares = useCallback(
    (by = 1) => {
      if (shared) engagement.recordShare(reelId, by);
      else setLocalShares((n) => n + by);
    },
    [shared, engagement, reelId]
  );
  const showToast = useCallback((text) => setToast({ text, id: Date.now() }), []);

  // Load the link when the sheet opens, so "Copy link" etc. are instant.
  // No web address (local dev) → the app link, which still works on phones with TripTape.
  // A tape's link never changes, so each one is fetched once per app session.
  useEffect(() => {
    if (!sheetVisible || link || !canSendInApp) return;
    if (linkCache.has(reelId)) {
      setLink(linkCache.get(reelId));
      return;
    }
    getReelLink(reelId)
      .then((l) => {
        const url = l.webUrl || l.appUrl;
        linkCache.set(reelId, url);
        setLink(url);
      })
      .catch(() => {});
  }, [sheetVisible, link, canSendInApp, reelId]);

  // The phone's own share menu. Cancelling it is a normal outcome, not an
  // error. (Android always reports `sharedAction`.)
  const shareExternally = useCallback(async () => {
    if (sharingRef.current) return; // ignore extra taps while it's opening
    sharingRef.current = true;
    try {
      const result = await Share.share({
        title: reel.location ? `Travel tape — ${reel.location}` : 'TripTape travel tape',
        message: buildShareMessage(reel, link),
      });
      if (result.action === Share.sharedAction) countShares(1);
    } catch (error) {
      console.warn('[useReelShare] Error sharing reel:', error);
    } finally {
      sharingRef.current = false;
    }
  }, [reel, link, countShares]);

  // Tries each URL in turn (an app that isn't installed fails), then falls
  // back to the phone's share menu.
  const openFirst = useCallback(
    async (urls) => {
      for (const url of urls) {
        try {
          await Linking.openURL(url);
          countShares(1);
          return;
        } catch {
          // not installed: try the next one
        }
      }
      shareExternally();
    },
    [countShares, shareExternally]
  );

  const copyLink = useCallback(async () => {
    try {
      // Loaded only when used: builds made before expo-clipboard was added
      // don't have it, and fall back to the share menu instead of crashing.
      const Clipboard = require('expo-clipboard');
      await Clipboard.setStringAsync(link || buildShareMessage(reel));
      showToast('Link copied');
    } catch {
      shareExternally();
    }
  }, [link, reel, showToast, shareExternally]);

  const openApp = useCallback(
    (key) => {
      const text = encodeURIComponent(buildShareMessage(reel, link));
      const subject = encodeURIComponent(
        reel.location ? `A travel tape from ${reel.location}` : 'A travel tape on TripTape'
      );
      switch (key) {
        case 'whatsapp':
          return openFirst([`whatsapp://send?text=${text}`]);
        case 'instagram':
          // Opens Instagram's "send to" (Direct) with the text, on recent versions.
          return openFirst([`instagram://sharesheet?text=${text}`]);
        case 'copy':
          return copyLink();
        case 'gmail':
          return openFirst([
            ...(Platform.OS === 'ios' ? [`googlegmail://co?subject=${subject}&body=${text}`] : []),
            `mailto:?subject=${subject}&body=${text}`, // Android: Gmail handles mailto
          ]);
        case 'messages':
          return openFirst([Platform.OS === 'ios' ? `sms:&body=${text}` : `sms:?body=${text}`]);
        case 'telegram':
          return openFirst([`tg://msg?text=${text}`]);
        default:
          return shareExternally();
      }
    },
    [reel, link, openFirst, copyLink, shareExternally]
  );

  const handleShare = useCallback(() => {
    if (!canSendInApp) return shareExternally();
    if (!engagement.meId) return navigation.navigate('Auth'); // sending needs an account
    setSheetVisible(true);
    return undefined;
  }, [canSendInApp, engagement, navigation, shareExternally]);

  const onSentInApp = useCallback(
    (count) => {
      countShares(count);
      showToast('Sent');
    },
    [countShares, showToast]
  );

  return {
    shares,
    handleShare,
    sheetVisible,
    closeSheet: useCallback(() => setSheetVisible(false), []),
    onSentInApp,
    openApp,
    toast,
  };
}

export default useReelShare;
