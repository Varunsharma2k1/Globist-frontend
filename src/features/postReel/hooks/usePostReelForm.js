import { useEffect, useState } from 'react';
import { Alert } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as tokenStore from '../../../api/tokenStore';
import { useAuth } from '../../../hooks/useAuth';
import { useTripLedger } from '../../../hooks/useTripLedger';
import { publishReel } from '../../../api';
import { requestRatingCheck } from '../../ratings/components/RatingGate';
import { goHome } from '../../../navigation/navigationRef';
import { startReelUpload, canQueueUpload, MAX_WAITING } from '../uploadQueue';

// Every tape is tagged 'mountain' for now (TripTape only lists Himachal /
// Uttarakhand trips), so the user isn't asked to pick a category. The feed
// still uses it for the tape's background colour.
const imageType = 'mountain';

// The R2 upload needs a server session; without one fall back to the legacy path.
async function hasRealSession() {
  await tokenStore.load();
  return tokenStore.hasSession();
}

/**
 * Owns the Post Reel form's state — media pick, caption/location, sound on/off
 * — and submission.
 *
 * Two ways in:
 * - the + button: a plain tape, never tagged to an agency;
 * - "Post tape" on a booked trip (My Trips / invoice): the tape is tied to
 *   that booking. The server checks the booking is the user's own and takes
 *   the agency from it, so tagging can't be faked. It also credits the
 *   traveller's wallet (see features/wallet/utils/ledger). The reel is
 * saved to the on-device ledger, which drives the feed / agency page /
 * wallet for now; uploading the video and mirroring the reel to the backend
 * are best-effort, so posting works offline or with a mock session too.
 *
 * - "Post tape & earn" on a past hostel/stay (My stays): `stayLink` (see
 *   api/stays stayTapeParams). Same rules; the server takes the host and the
 *   stay from that stay booking.
 *
 * @param {Object} navigation
 * @param {string} [initialBookingId] - the booked trip this tape is for (fixed, not changeable)
 * @param {Object} [stayLink] - or the stay booking it's for: { bookingId, name, hostName, location, reward, posted }
 * @param {Object} [serverBooking] - a server booking from My Trips (WhatsApp flow)
 * @param {Object} [sharedVideo] - { uri, mimeType, name } shared in from another app
 */
export function usePostReelForm(
  navigation,
  initialBookingId,
  stayLink,
  serverBooking,
  sharedVideo
) {
  const { user } = useAuth();
  const { myBookings, postReel } = useTripLedger();
  // From My Trips on a server booking (WhatsApp flow; booker or companion):
  // shaped like a ledger booking for the tag card. Points are the server's.
  const fromServer = serverBooking?._id
    ? {
        _id: serverBooking._id,
        backendId: serverBooking._id,
        serverOnly: true,
        trip: { title: serverBooking.title, location: serverBooking.location },
        agency: { name: serverBooking.agencyName },
      }
    : null;
  const initialBooking = fromServer || myBookings.find((b) => b._id === initialBookingId);
  const linkedStay = !initialBooking && stayLink?.bookingId ? stayLink : null;

  const [caption, setCaption] = useState('');
  const [location, setLocation] = useState(
    initialBooking?.trip?.location || linkedStay?.location || ''
  );
  const [media, setMedia] = useState(null); // { uri, type, name }
  // Shared into TripTape from another app (navigation/shareIntent): use that video.
  useEffect(() => {
    if (!sharedVideo?.uri) return;
    setMedia({
      uri: sharedVideo.uri,
      type: 'video/mp4',
      mimeType: sharedVideo.mimeType,
      name: sharedVideo.name || 'shared-tape.mp4',
    });
  }, [sharedVideo?.uri, sharedVideo?.mimeType, sharedVideo?.name]);
  // "Sound off" = the tape is posted without its audio. The same switch
  // drives the preview card, the full Preview and the posted tape, so what
  // they hear while posting is what everyone hears in the feed.
  const [soundOn, setSoundOn] = useState(true);
  const toggleSound = () => setSoundOn((on) => !on);
  const [loading, setLoading] = useState(false);

  // Only set when opened from a booked trip; the + button never links one.
  const linkedBooking = initialBooking || null;

  const handlePickMedia = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission Needed', 'Allow video access to upload a tape.');
      return;
    }

    // Full quality: the picker hands over the original video untouched
    // (no `quality`, which only compresses photos; iOS's default export
    // preset is Passthrough). The server makes the 1080p version, so
    // squeezing it here would only throw away detail.
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['videos'],
      videoMaxDuration: 90,
    });

    if (result.canceled || !result.assets?.length) return;
    const asset = result.assets[0];
    setMedia({
      uri: asset.uri,
      type: 'video/mp4',
      mimeType: asset.mimeType,
      name: asset.fileName || 'reel-video.mp4',
    });
  };

  // Builds a reel-shaped object (no `_id`, so ReelItem treats it as an
  // unsaved preview — zero likes/comments, no network calls) for the
  // Instagram-style "Preview" modal.
  const previewReel = media && {
    mediaUrl: media.uri,
    caption,
    location,
    imageType,
    likes: 0,
    creatorHandle: `@${(user?.name || 'explorer').toLowerCase().replace(/\s+/g, '_')}`,
    creatorTier: `${user?.explorerTier || 'Gold'} Creator`,
    user,
    agency: linkedBooking?.agency || (linkedStay?.hostName ? { name: linkedStay.hostName } : null),
  };

  const handleSubmit = async () => {
    if (!caption || !location) {
      Alert.alert('Required Fields', 'Please add a caption and destination location.');
      return;
    }
    if (!media) {
      Alert.alert('Video Required', 'Please upload a video to post a tape.');
      return;
    }

    if (linkedBooking?.reelId || linkedStay?.posted) {
      Alert.alert(
        'Already posted',
        `You have already posted a tape for this ${linkedStay ? 'stay' : 'trip'}.`
      );
      return;
    }

    // Several tapes can be posted in a row: they upload one after another.
    if (!canQueueUpload()) {
      Alert.alert(
        'Lots of tapes posting',
        `${MAX_WAITING} tapes are already waiting to upload. Try again once one has finished.`
      );
      return;
    }

    // Quick checks that need an answer before leaving this screen.
    setLoading(true);
    const signedIn = await hasRealSession();
    setLoading(false);
    if (!signedIn) {
      Alert.alert("Couldn't post tape", 'Please sign in again to post.');
      return;
    }

    // The server derives the agency from this booking (its own id: backendId).
    const details = {
      caption,
      location,
      imageType,
      muted: !soundOn, // the server strips the audio track when this is true
      bookingId: linkedBooking?.backendId || undefined,
      stayBookingId: linkedStay?.bookingId || undefined,
    };
    const tripBooking = linkedBooking;

    // Like Instagram: the upload carries on in the background, the banner at
    // the top and the status-bar notification show its progress, and the
    // user goes back to Home.
    // Everything inside `run` happens after this screen has closed.
    startReelUpload({
      videoUri: media.uri,
      run: async ({ onStage, onProgress }) => {
        // R2 pipeline: direct upload -> transcode -> HLS on the CDN.
        const backendReel = await publishReel(media, details, onStage, onProgress);

        const { reward } = postReel({
          user,
          // Server bookings aren't on this phone: the tape shows locally untagged,
          // and the server keeps the tag and the points.
          bookingId: tripBooking?.serverOnly ? undefined : tripBooking?._id,
          stayTag: linkedStay || undefined,
          caption,
          location,
          mediaUrl: backendReel.mediaUrl || media.uri,
          imageType,
          muted: !soundOn,
          backendId: backendReel?._id || null,
        });

        const stillProcessing = backendReel?.status === 'processing';
        const posted = stillProcessing
          ? 'Uploaded! It shows in the feed in a minute.'
          : 'Your tape is posted!';

        if (linkedStay && reward) {
          return `${posted} ₹${reward.toLocaleString('en-IN')} added to your wallet.`;
        }
        if (tripBooking?.backendId) {
          // A tape from a trip: rating that trip (stars + comment) is required
          // before carrying on. RatingGate shows the sheet over Home.
          const earned = tripBooking.serverOnly
            ? ' Your points show in Points once they unlock.'
            : reward
              ? ` ₹${reward.toLocaleString('en-IN')} added to your wallet.`
              : '';
          requestRatingCheck({ intro: `${posted}${earned}` });
        }
        return posted; // shown in the banner
      },
    });

    goHome();
  };

  return {
    caption,
    setCaption,
    location,
    setLocation,
    media,
    handlePickMedia,
    soundOn,
    toggleSound,
    linkedBooking,
    linkedStay,
    loading,
    loadingLabel: null,
    previewReel,
    handleSubmit,
  };
}

export default usePostReelForm;
