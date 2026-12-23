import { useCallback } from 'react';
import { Alert } from 'react-native';
import { deleteReel } from '../../../api/reels';
import { apiMessage } from '../../../api/agencyPortal';
import { useTripLedger } from '../../../hooks/useTripLedger';
import { markReelRemoved } from '../removedReels';

const isServerId = (id) => /^[a-f0-9]{24}$/i.test(String(id || ''));

/**
 * "Delete this tape" (own tapes only: the server refuses anyone else's).
 * Asks first, deletes it on the server (DB, feed, likes/comments and the
 * video files), drops it from this phone's ledger and from every list on
 * screen. Returns confirmDelete(reel, onDeleted?).
 */
export function useDeleteTape() {
  const { removeReel } = useTripLedger();

  return useCallback(
    (reel, onDeleted) => {
      const serverId = isServerId(reel?._id) ? reel._id : reel?.backendId;
      const tagged = Boolean(reel?.isAffiliate || reel?.bookingId || reel?.agency);
      Alert.alert(
        'Delete this tape?',
        `It’s removed from your profile, the feed and anywhere it was shared, along with its likes and comments. This can’t be undone.${
          tagged
            ? '\n\nAny reward it earned stays in your wallet, but that trip or stay can’t be tagged in another tape.'
            : ''
        }`,
        [
          { text: 'Keep it', style: 'cancel' },
          {
            text: 'Delete',
            style: 'destructive',
            onPress: async () => {
              try {
                if (isServerId(serverId)) await deleteReel(serverId);
              } catch (e) {
                // Already gone on the server (deleted on another phone): finish the job here.
                if (e?.response?.status !== 404) {
                  Alert.alert('Couldn’t delete the tape', apiMessage(e));
                  return;
                }
              }
              removeReel(serverId, reel?.localId || reel?._id);
              markReelRemoved(serverId, reel?._id, reel?.localId);
              onDeleted?.(reel);
            },
          },
        ]
      );
    },
    [removeReel]
  );
}

export default useDeleteTape;
