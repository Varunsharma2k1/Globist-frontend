import React, { memo, useCallback, useEffect, useRef, useState } from 'react';
import { View, Image, StyleSheet, TouchableWithoutFeedback, Alert } from 'react-native';
import { VideoView } from 'expo-video';
import { useAuth } from '../../../hooks/useAuth';
import { useOpenProfile } from '../../../hooks/useOpenProfile';
import { useTheme } from '../../../hooks/useTheme';
import { SPACING } from '../../../theme';
import { useReelPlayback } from '../hooks/useReelPlayback';
import { useReelLike } from '../hooks/useReelLike';
import { useReelComments } from '../hooks/useReelComments';
import { useReelShare } from '../hooks/useReelShare';
import ReelBackground, { categoryKey } from './ReelBackground';
import ReelGradient from './ReelGradient';
import ReelCenterControls from './ReelCenterControls';
import ReelHeartBurst from './ReelHeartBurst';
import { recordTape } from '../../taste/taste';
import ReelActionsRail from './ReelActionsRail';
import ReelInfoOverlay from './ReelInfoOverlay';
import ReelBookingBar from './ReelBookingBar';
import ReelCommentsSheet from './ReelCommentsSheet';
import ReelMoreSheet from './ReelMoreSheet';

const DOUBLE_TAP_MS = 300;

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
  shouldLoad = true,
  muted,
  onToggleMute,
  onCreatorPress,
  onAgencyPress,
  onBookPress,
  bookingPending,
}) {
  const { colors } = useTheme();
  const { user } = useAuth();
  const [commentsVisible, setCommentsVisible] = useState(false);
  const openProfile = useOpenProfile();
  const [moreVisible, setMoreVisible] = useState(false);
  const heartBurstRef = useRef(null);
  const lastTapRef = useRef(0);
  const singleTapTimerRef = useRef(null);
  const surfaceSizeRef = useRef({ width: 0, height: 0 });

  const {
    hasVideo,
    isLoaded,
    player,
    paused,
    controlsVisible,
    handleTogglePlay,
    handleToggleMute,
  } = useReelPlayback({ mediaUrl: reel.mediaUrl, shouldLoad, isActive, muted, onToggleMute });
  const { likes, liked, handleLike, likeOnce } = useReelLike(reel);
  const { comments, commentCount, commentText, setCommentText, handlePostComment } =
    useReelComments(reel, commentsVisible);
  const { shares, handleShare } = useReelShare(reel);

  useEffect(() => () => clearTimeout(singleTapTimerRef.current), []);

  // Learn what this person enjoys: a tape on screen for ~3 s counts as a watch
  // (skipped tapes don't), a like counts double. Feeds "Because you watched …".
  useEffect(() => {
    if (!isActive) return undefined;
    const t = setTimeout(() => recordTape(reel, 1), 3000);
    return () => clearTimeout(t);
  }, [isActive, reel]);
  useEffect(() => {
    if (liked) recordTape(reel, 2);
    // only when it turns liked
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [liked]);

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

  const tone = colors.reelTone[categoryKey(reel.imageType)] || colors.reelTone.default;
  const sizeStyle = height ? { height } : styles.fill;

  return (
    <View style={[styles.container, sizeStyle, { backgroundColor: tone }]}>
      <ReelBackground imageType={reel.imageType} location={reel.location} />

      {/* Thumbnail shows instantly (and for unloaded reels) until video frames arrive. */}
      {reel.thumbnailUrl ? (
        <Image
          source={{ uri: reel.thumbnailUrl }}
          style={StyleSheet.absoluteFill}
          resizeMode="cover"
        />
      ) : null}

      {hasVideo && isLoaded && (
        <VideoView
          style={StyleSheet.absoluteFill}
          player={player}
          contentFit="cover"
          nativeControls={false}
        />
      )}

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
          muted={muted}
          onTogglePlay={handleTogglePlay}
          onToggleMute={handleToggleMute}
          centerOffset={controlsOffset}
        />
      )}

      <View
        style={[styles.bottomArea, { paddingBottom: SPACING.md + bottomInset }]}
        pointerEvents="box-none"
      >
        <View style={styles.infoRow} pointerEvents="box-none">
          <ReelInfoOverlay reel={reel} onCreatorPress={onCreatorPress} />
          <ReelActionsRail
            liked={liked}
            likes={likes}
            commentCount={commentCount}
            shares={shares}
            onLike={handleLike}
            onOpenComments={() => setCommentsVisible(true)}
            onShare={handleShare}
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

      <ReelMoreSheet
        visible={moreVisible}
        onClose={() => setMoreVisible(false)}
        onReport={handleReport}
      />

      <ReelCommentsSheet
        visible={commentsVisible}
        comments={comments}
        commentText={commentText}
        onChangeText={setCommentText}
        onPostComment={handlePostComment}
        onClose={() => setCommentsVisible(false)}
        currentUserName={user?.name}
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
