import { useEffect } from 'react';
import { Alert } from 'react-native';
import Constants from 'expo-constants';
import { useShareIntent } from 'expo-share-intent';
import { openWhenReady } from './deepLinks';

/**
 * TripTape in the phone's share menu: someone finishes editing a video in
 * another app (CapCut, InShot, Gallery…), taps Share → TripTape, and lands
 * on "Post a tape" with that video already picked.
 *
 * Native only (app.json plugin "expo-share-intent"; needs a build). In Expo Go
 * the native part isn't there, so the hook is switched off and does nothing.
 * Only videos are accepted (the menu only offers TripTape for videos).
 */
const IN_EXPO_GO = Constants.executionEnvironment === 'storeClient';
export const MAX_SHARED_SECONDS = 90; // same limit as picking from the gallery

/** Mount once next to useDeepLinks (App.js). */
export function useSharedVideo() {
  const { hasShareIntent, shareIntent, resetShareIntent } = useShareIntent({
    disabled: IN_EXPO_GO,
    resetOnBackground: true,
  });

  useEffect(() => {
    if (!hasShareIntent) return;
    const file = (shareIntent.files || []).find((f) =>
      String(f.mimeType || '').startsWith('video/')
    );
    resetShareIntent();
    if (!file?.path) {
      Alert.alert('TripTape', 'Share a video to post it as a tape.');
      return;
    }
    // `duration` is in milliseconds (when the sending app tells us).
    if (file.duration && file.duration / 1000 > MAX_SHARED_SECONDS + 0.5) {
      Alert.alert(
        'Too long',
        `Tapes can be up to ${MAX_SHARED_SECONDS} seconds. Trim it and share again.`
      );
      return;
    }
    openWhenReady('PostReel', {
      sharedVideo: {
        uri: file.path,
        mimeType: file.mimeType,
        name: file.fileName || 'shared-tape.mp4',
      },
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasShareIntent]);
}
