import React, { memo, useCallback, useEffect, useRef, useState } from 'react';
import {
  View,
  Animated,
  StyleSheet,
  TouchableWithoutFeedback,
  Alert,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { VideoView } from 'expo-video';
import { useOpenProfile } from '../../../hooks/useOpenProfile';
import { useAuth } from '../../../hooks/useAuth';
import { useDeleteTape } from '../hooks/useDeleteTape';
import { useTheme } from '../../../hooks/useTheme';
import { SPACING } from '../../../theme';
import { useReelPlayback } from '../hooks/useReelPlayback';
import { useReelLike } from '../hooks/useReelLike';
import { useReelComments } from '../hooks/useReelComments';
import { useReelShare } from '../hooks/useReelShare';
import { categoryKey } from './ReelBackground';
import ReelPoster from './ReelPoster';
import ReelGradient from './ReelGradient';
import ReelCenterControls from './ReelCenterControls';
import ReelHeartBurst from './ReelHeartBurst';
import { useReelWatch } from '../hooks/useReelWatch';
import ReelActionsRail from './ReelActionsRail';
import ReelInfoOverlay from './ReelInfoOverlay';
import ReelProgressBar, { PROGRESS_SPACE } from './ReelProgressBar';
import ReelBookingBar, { BOOKING_BAR_HEIGHT } from './ReelBookingBar';
import ReelCommentsSheet, { COMMENTS_SHEET_SHARE } from './ReelCommentsSheet';
import ReelMoreSheet from './ReelMoreSheet';
import ReelShareSheet from './ReelShareSheet';
import ShareToast from './ShareToast';

const DOUBLE_TAP_MS = 300;
// Comments open: gap around the shrunk video, and how round its corners look.
const SMALL_VIDEO_GAP = 12;
const SMALL_VIDEO_RADIUS = 16;
const TYPING_MS = 220; // video shrinking further when the keyboard opens
const TYPING_DIM = 0.45; // how dark the video gets while typing (0 = not at all)

// Room under the Book bar: the progress bar's touch strip plus a small gap,
// so the bar sits evenly between the Book bar and the tape's bottom edge.
const BOTTOM_ROOM = PROGRESS_SPACE + SPACING.xs;
/**
 * ReelItem Component
 *
 * One full reel page: video (or a poster placeholder), scrims, play/pause +
 * double-tap-to-like, the caption/actions row, the Book Trip bar, and the
 * comments sheet. Pure orchestration — playback, likes, comments, and
 * sharing each live in their own hook (see ../hooks), and every overlay
 * region is its own component.
 *
 * Sizing: pass `height` for a feed page (it must match the list's snap
 * interval exactly), or omit it to fill the parent (e.g. a full-screen
 * preview). `bottomInset` pads the bottom bar clear of the home indicator
 * when nothing else (like the tab bar) already does.
 */
function ReelItem({
  reel,
  height,
  bottomInset = 0,
  controlsOffset = 0,
  isActive,
  player: pooledPlayer, // from the screen's pool; leave out to have ReelItem make its own
  shouldLoad = true,
  muted,
  onToggleMute,
  onCreatorPress,
  onAgencyPress,
  onBookPress,
  bookingPending,
  onDeleted, // after deleting your own tape from its menu (e.g. the viewer goes back)
}) {
  const { colors } = useTheme();
  // Posted with "Sound off" (reel.muted): always plays silent, whatever the
  // feed's mute setting is. The server has removed its audio track anyway.
  const soundless = Boolean(reel.muted);
  const [commentsVisible, setCommentsVisible] = useState(false);
  const openProfile = useOpenProfile();
  const [moreVisible, setMoreVisible] = useState(false);
  const heartBurstRef = useRef(null);
  const lastTapRef = useRef(0);
  const singleTapTimerRef = useRef(null);
  const surfaceSizeRef = useRef({ width: 0, height: 0 });
  const insets = useSafeAreaInsets();
  const { height: screenHeight } = useWindowDimensions();

  // Comments open → the video shrinks into the space above the sheet and keeps
  // playing (Instagram-style). `commentsAnim` is shared with the sheet: 0 =
  // closed, 1 = open, and in between while it slides or you drag it.
  const commentsAnim = useRef(new Animated.Value(0)).current;
  // Typing a comment → the sheet gets short and moves up with the keyboard, so
  // the video shrinks a bit more to fit above it, and dims. 0 = not typing, 1 = typing.
  const typingAnim = useRef(new Animated.Value(0)).current;
  // Where the sheet's top edge is while typing (the sheet tells us).
  const [typingSheetTop, setTypingSheetTop] = useState(screenHeight / 2);
  const handleTypingChange = useCallback(
    (top) => {
      if (top != null) setTypingSheetTop(top); // kept after typing, for the way back
      Animated.timing(typingAnim, {
        toValue: top != null ? 1 : 0,
        duration: TYPING_MS,
        useNativeDriver: true,
      }).start();
    },
    [typingAnim]
  );

  // Fit the video between the status bar and a sheet whose top edge is at
  // `sheetTop`, with a small gap around. Returns how much to shrink it (e.g.
  // 0.33 = a third of its size) and how far to move its centre up.
  // (The reel fills the screen from the top, so screen and reel line up.)
  const reelHeight = height || screenHeight;
  const fitAbove = (sheetTop) => {
    const room = Math.max(60, sheetTop - insets.top - SMALL_VIDEO_GAP * 2);
    return {
      scale: Math.min(1, room / reelHeight),
      shift: insets.top + SMALL_VIDEO_GAP + room / 2 - reelHeight / 2,
    };
  };
  const open = fitAbove(screenHeight * (1 - COMMENTS_SHEET_SHARE)); // comments open
  const typing = fitAbove(typingSheetTop); // comments open + typing
  // Two animations stacked: opening the comments takes it from full size to
  // `open`; typing takes it the rest of the way from `open` to `typing`.
  const videoMotion = {
    transform: [
      {
        translateY: Animated.add(
          commentsAnim.interpolate({ inputRange: [0, 1], outputRange: [0, open.shift] }),
          typingAnim.interpolate({
            inputRange: [0, 1],
            outputRange: [0, typing.shift - open.shift],
          })
        ),
      },
      {
        scale: Animated.multiply(
          commentsAnim.interpolate({ inputRange: [0, 1], outputRange: [1, open.scale] }),
          typingAnim.interpolate({
            inputRange: [0, 1],
            outputRange: [1, typing.scale / open.scale],
          })
        ),
      },
    ],
  };
  // A dark film over the video while typing.
  const typingDim = {
    opacity: typingAnim.interpolate({ inputRange: [0, 1], outputRange: [0, TYPING_DIM] }),
  };
  // Rounded corners while shrunk. It's scaled down with the video, so make it
  // bigger by the same amount to LOOK like SMALL_VIDEO_RADIUS.
  const videoCorners = commentsVisible && {
    borderRadius: SMALL_VIDEO_RADIUS / open.scale,
    overflow: 'hidden',
  };
  // The caption, buttons and gradient fade out quickly as the sheet comes up...
  const overlayFade = {
    opacity: commentsAnim.interpolate({
      inputRange: [0, 0.4],
      outputRange: [1, 0],
      extrapolate: 'clamp',
    }),
  };
  // ...and a dark background fades in around the shrunk video.
  const darkBehind = { opacity: commentsAnim };

  const {
    hasVideo,
    isLoaded,
    player,
    frameReady,
    onFirstFrame,
    paused,
    controlsVisible,
    handleTogglePlay,
    handleToggleMute,
  } = useReelPlayback({
    mediaUrl: reel.mediaUrl,
    player: pooledPlayer,
    shouldLoad,
    isActive,
    muted: muted || soundless,
    // A soundless tape can't be unmuted, and tapping its speaker mustn't
    // flip the feed's shared mute for the tapes after it.
    onToggleMute: soundless ? () => {} : onToggleMute,
  });
  const { likes, liked, handleLike, likeOnce } = useReelLike(reel);
  const commentThread = useReelComments(reel, commentsVisible);
  const { commentCount } = commentThread;
  const share = useReelShare(reel);

  useEffect(() => () => clearTimeout(singleTapTimerRef.current), []);

  // Watched ~3 s → taste profile + view count (see the hook).
  useReelWatch(reel, isActive, liked);

  // A single tap toggles play/pause, a double tap likes. The single-tap
  // action waits out the double-tap window so a like doesn't also pause.
  // The heart pops at the exact spot that was tapped.
  const handleSurfacePress = useCallback(
    (event) => {
      const now = Date.now();
      if (now - lastTapRef.current < DOUBLE_TAP_MS) {
        clearTimeout(singleTapTimerRef.current);
        lastTapRef.current = 0;
        likeOnce();
        const { locationX, locationY } = event?.nativeEvent || {};
        const { width: w, height: h } = surfaceSizeRef.current;
        heartBurstRef.current?.play(locationX ?? w / 2, locationY ?? h / 2);
        return;
      }
      lastTapRef.current = now;
      singleTapTimerRef.current = setTimeout(() => {
        if (hasVideo) handleTogglePlay();
      }, DOUBLE_TAP_MS);
    },
    [likeOnce, hasVideo, handleTogglePlay]
  );

  const handleReport = () =>
    Alert.alert('Report submitted', 'Thanks — our team will review this tape.');

  // Your own tape (and a saved one, not an unsaved preview): delete instead of report.
  const { user: me } = useAuth();
  const confirmDelete = useDeleteTape();
  const ownerId = reel.user?._id || reel.user;
  const isMine = Boolean(me?._id && reel._id && String(ownerId) === String(me._id));
  const handleDelete = isMine ? () => confirmDelete(reel, onDeleted) : undefined;

  const tone = colors.reelTone[categoryKey(reel.imageType)] || colors.reelTone.default;
  const sizeStyle = height ? { height } : styles.fill;

  return (
    <View style={[styles.container, sizeStyle, { backgroundColor: tone }]}>
      <Animated.View style={[styles.darkBehind, darkBehind]} pointerEvents="none" />

      {/* The video (and its poster): shrinks when the comments open. */}
      <Animated.View style={[StyleSheet.absoluteFill, videoMotion, videoCorners]}>
        {hasVideo && isLoaded && (
          <VideoView
            style={StyleSheet.absoluteFill}
            player={player}
            contentFit="cover"
            nativeControls={false}
            // Android: the default "surfaceView" flashes black when a reel
            // starts inside a scrolling list. "textureView" draws like a normal
            // view, so there's no flash. (iOS ignores this prop.)
            surfaceType="textureView"
            onFirstFrameRender={onFirstFrame}
          />
        )}

        {/* Covers the video until its first frame is drawn (no black flash). */}
        <ReelPoster reel={reel} tone={tone} hidden={hasVideo && isLoaded && frameReady} />

        {/* Dims the video while you type a comment. */}
        <Animated.View style={[styles.darkFilm, typingDim]} pointerEvents="none" />
      </Animated.View>

      {/* Everything drawn over the video: fades out when the comments open. */}
      <Animated.View style={[StyleSheet.absoluteFill, overlayFade]} pointerEvents="box-none">
        <ReelGradient />

        <TouchableWithoutFeedback onPress={handleSurfacePress}>
          <View
            style={StyleSheet.absoluteFill}
            onLayout={(e) => {
              surfaceSizeRef.current = e.nativeEvent.layout;
            }}
          />
        </TouchableWithoutFeedback>

        <ReelHeartBurst ref={heartBurstRef} />

        {hasVideo && (
          <ReelCenterControls
            visible={controlsVisible}
            paused={paused}
            muted={muted || soundless}
            soundless={soundless}
            onTogglePlay={handleTogglePlay}
            onToggleMute={handleToggleMute}
            centerOffset={controlsOffset}
          />
        )}

        <View
          style={[styles.bottomArea, { paddingBottom: BOTTOM_ROOM + bottomInset }]}
          pointerEvents="box-none"
        >
          <View style={styles.infoRow} pointerEvents="box-none">
            <ReelInfoOverlay reel={reel} onCreatorPress={onCreatorPress} />
            <ReelActionsRail
              // Same height on every tape: without a Book bar under the
              // caption, lift the rail by the bar's height + gap instead.
              liftBy={reel.agency ? 0 : BOOKING_BAR_HEIGHT + SPACING.md}
              liked={liked}
              likes={likes}
              commentCount={commentCount}
              shares={share.shares}
              onLike={handleLike}
              onOpenComments={() => setCommentsVisible(true)}
              onShare={share.handleShare}
              onMore={() => setMoreVisible(true)}
            />
          </View>

          {/* Only tapes tagged to an agency get the Book bar. */}
          {reel.agency ? (
            <ReelBookingBar
              agency={reel.agency}
              location={reel.location}
              onAgencyPress={onAgencyPress ? () => onAgencyPress(reel.agency) : undefined}
              pending={bookingPending}
              onPress={onBookPress ? () => onBookPress(reel) : undefined}
            />
          ) : null}
        </View>

        {/* How much of the tape has played, along the very bottom. */}
        {hasVideo && isLoaded ? (
          <ReelProgressBar player={player} active={isActive} bottom={bottomInset} />
        ) : null}
      </Animated.View>

      <ReelMoreSheet
        visible={moreVisible}
        onClose={() => setMoreVisible(false)}
        onReport={handleReport}
        onDelete={handleDelete}
      />

      {/* "Send to" sheet: friends and chats, plus WhatsApp, Instagram, Copy link… */}
      <ReelShareSheet
        visible={share.sheetVisible}
        reel={reel}
        onClose={share.closeSheet}
        onSent={share.onSentInApp}
        onApp={share.openApp}
      />

      {/* "Sent" / "Link copied": pops up on the tape, then fades. */}
      <ShareToast toast={share.toast} />

      <ReelCommentsSheet
        visible={commentsVisible}
        thread={commentThread}
        onClose={() => setCommentsVisible(false)}
        progress={commentsAnim}
        onTypingChange={handleTypingChange}
        onOpenUser={(person) => {
          setCommentsVisible(false);
          openProfile(person);
        }}
      />
    </View>
  );
}

export default memo(ReelItem);

const styles = StyleSheet.create({
  container: {
    width: '100%',
    overflow: 'hidden',
  },
  fill: {
    flex: 1,
  },
  darkBehind: {
    ...StyleSheet.absoluteFill,
    backgroundColor: '#000000',
  },
  darkFilm: {
    ...StyleSheet.absoluteFill,
    backgroundColor: '#000000',
  },
  bottomArea: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    gap: SPACING.md,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
  },
});
