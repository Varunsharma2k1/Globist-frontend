import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  FlatList,
  ActivityIndicator,
  PixelRatio,
  Animated,
  Keyboard,
  TextInput,
  StyleSheet,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useIsFocused } from '@react-navigation/native';
import ReelItem from '../../../components/ReelItem';
import { useAuth } from '../../../hooks/useAuth';
import * as shareTargets from '../../chat/shareTargetsCache';
import { useOpenProfile } from '../../../hooks/useOpenProfile';
import { useRequireAuth } from '../../../hooks/useRequireAuth';
import { useTheme } from '../../../hooks/useTheme';
import { useReelsFeed } from '../hooks/useReelsFeed';
import { useInfiniteReelPaging } from '../hooks/useInfiniteReelPaging';
import { useReelPlayerPool } from '../hooks/useReelPlayerPool';
import { tabBarHeightFor } from '../../../navigation/GlassTabBar';
import { useReelBooking } from '../hooks/useReelBooking';
import { useTabSwipe } from '../hooks/useTabSwipe';
import ReelsHeaderOverlay from '../components/ReelsHeaderOverlay';
import ReelsEmptyState from '../components/ReelsEmptyState';
import ReelLoadingSkeleton from '../components/ReelLoadingSkeleton';
import { usePinnedReel } from '../hooks/usePinnedReel';

/**
 * ReelsScreen Component
 *
 * Vertical video reel feed displaying creator travel content, looping the
 * fetched reels endlessly in both scroll directions. Data fetching,
 * infinite-paging math, booking, and the dark-tab-bar-while-focused
 * behavior each live in their own hook (see ../hooks) — this file is just
 * the layout.
 *
 * Page sizing: every reel page is exactly the height of the feed's own
 * measured container (via onLayout), rounded to a whole device pixel, and
 * the list snaps on that same interval. Deriving it from the window height
 * minus an assumed tab bar height broke on devices where the window
 * dimensions don't match the space actually given to the screen (Android
 * system bars, edge-to-edge, notches), and fractional page heights drifted
 * further out of alignment the deeper the looped list went.
 */
// Extra push down for the play/mute controls so they sit at the visual
// centre of the phone (tuned on a Pixel 9).
const CONTROLS_NUDGE = 20;
// Ask for the next page when this many reels are left, so it's ready before
// the viewer gets there.
const PREFETCH_WHEN_LEFT = 3;
const SHARE_PREFETCH_DELAY_MS = 2000; // after the first tape has started

export default function ReelsScreen({ navigation, route }) {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const insets = useSafeAreaInsets();
  const isFocused = useIsFocused();
  const { user } = useAuth();
  const { requireAuth } = useRequireAuth(navigation);
  const [muted, setMuted] = useState(false);
  const [reelHeight, setReelHeight] = useState(0);

  // Height of the glass tab bar (it turns dark by itself on this tab).
  const tabBarHeight = tabBarHeightFor(insets);

  const { reels: feedReels, loading, error, retry, loadMore, hasMore, singlePage } = useReelsFeed();
  // A tape opened from elsewhere (a notification) goes on top of the feed.
  const pin = usePinnedReel(route?.params, feedReels);
  const reels = pin.reels;
  // A short feed that fits in one page loops endlessly (as before). A longer
  // one is a plain list that loads the next page as you scroll.
  const loop = singlePage;
  const {
    listRef,
    loopedReels,
    startIndex,
    activeIndex,
    onViewableItemsChanged,
    viewabilityConfig,
    getItemLayout,
    handleMomentumEnd,
  } = useInfiniteReelPaging(reels, reelHeight, 0, { loop, resetKey: pin.resetKey });
  // Players for the reel on screen, the next 5 and the previous one. They
  // stay alive (paused) while you're on another tab, so coming back is instant.
  const playerFor = useReelPlayerPool(loopedReels, activeIndex);

  useEffect(() => {
    if (!loop && hasMore && activeIndex >= reels.length - PREFETCH_WHEN_LEFT) loadMore();
  }, [loop, hasMore, activeIndex, reels.length, loadMore]);
  const { bookReel, pendingReelId } = useReelBooking(navigation, user?._id);

  // Warm the share sheet's "send to" list a moment after the tab opens (not
  // during the first video's load), so tapping Share shows it instantly.
  const meId = user && !user.isGuest ? user._id : null;
  useEffect(() => {
    if (!isFocused || !meId) return undefined;
    const timer = setTimeout(() => shareTargets.prefetch(meId), SHARE_PREFETCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [isFocused, meId]);
  const { translateX, panHandlers } = useTabSwipe(navigation, {
    left: 'ExploreTab',
    right: 'InboxTab',
  });

  const handleFeedLayout = useCallback((e) => {
    const measured = PixelRatio.roundToNearestPixel(e.nativeEvent.layout.height);
    // Typing a comment? Then keep the reels the size they are. On Android the
    // keyboard shrinks the window, which used to resize every reel: the list
    // then pointed at a different reel, the screen flickered, and the
    // comments sheet (which belongs to the reel you were on) closed.
    // A focused text box counts too: it's set the moment you tap the box,
    // before the keyboard has finished opening.
    const typing = TextInput.State.currentlyFocusedInput() != null || Keyboard.isVisible();
    if (measured > 0) {
      setReelHeight((prev) => {
        if (prev > 0 && typing) return prev; // already sized: don't resize while typing
        return Math.abs(prev - measured) < 0.5 ? prev : measured;
      });
    }
  }, []);

  const handleToggleMute = useCallback(() => setMuted((v) => !v), []);

  const openProfile = useOpenProfile();
  const handleCreatorPress = useCallback(
    (reel) =>
      openProfile({
        ...reel.user,
        creatorHandle: reel.creatorHandle,
        creatorTier: reel.creatorTier,
      }),
    [openProfile]
  );

  const handleAgencyPress = useCallback(
    (agency) => agency && navigation.navigate('AgencyProfile', { agency }),
    [navigation]
  );

  const renderItem = useCallback(
    ({ item, index }) => (
      <ReelItem
        reel={item}
        height={reelHeight}
        controlsOffset={tabBarHeight / 2 + CONTROLS_NUDGE}
        isActive={isFocused && index === activeIndex}
        player={playerFor(index)}
        muted={muted}
        onToggleMute={handleToggleMute}
        onCreatorPress={handleCreatorPress}
        onAgencyPress={handleAgencyPress}
        onBookPress={bookReel}
        bookingPending={pendingReelId != null && pendingReelId === item._id}
      />
    ),
    [
      reelHeight,
      tabBarHeight,
      isFocused,
      activeIndex,
      playerFor,
      muted,
      handleToggleMute,
      handleCreatorPress,
      handleAgencyPress,
      bookReel,
      pendingReelId,
    ]
  );

  const renderFeed = () => {
    // Opening a tape: its thumbnail + placeholder shapes until it's loaded.
    if (pin.pending) {
      return <ReelLoadingSkeleton thumb={pin.thumb} background={colors.reelTone.default} />;
    }
    if (loading) return <ActivityIndicator color={colors.white} style={styles.loader} />;
    if (error && reels.length === 0) return <ReelsEmptyState error onRetry={retry} />;
    if (reels.length === 0) return <ReelsEmptyState />;
    // Wait for the first measurement so items and snap points agree from
    // the very first frame.
    if (!reelHeight) return null;
    return (
      <FlatList
        // Looping: remount if the number of reels changes, so the loop's start
        // position stays right. Plain list: keep it mounted while pages are
        // appended; remount only if a new reel lands on top (e.g. one just posted).
        // A newly pinned tape (pin.resetKey) also remounts, to start on it.
        key={
          loop
            ? `loop-${reels.length}-${pin.resetKey ?? ''}`
            : `paged-${reels[0]?._id ?? 'none'}-${pin.resetKey ?? ''}`
        }
        ref={listRef}
        style={{ height: reelHeight }}
        data={loopedReels}
        keyExtractor={(item, index) => `${item._id || 'reel'}-${index}`}
        renderItem={renderItem}
        snapToInterval={reelHeight}
        snapToAlignment="start"
        disableIntervalMomentum
        decelerationRate="fast"
        showsVerticalScrollIndicator={false}
        bounces={false}
        overScrollMode="never"
        getItemLayout={getItemLayout}
        initialScrollIndex={startIndex}
        initialNumToRender={2}
        onMomentumScrollEnd={handleMomentumEnd}
        onViewableItemsChanged={onViewableItemsChanged}
        viewabilityConfig={viewabilityConfig}
        windowSize={3}
        // Keep the reels above and below attached even off screen (Android
        // detaches them by default). Detached, a video loses its picture, so the
        // next reel flashed its thumbnail when it slid in.
        removeClippedSubviews={false}
        maxToRenderPerBatch={2}
      />
    );
  };

  return (
    <>
      <View style={styles.backdrop}>
        <Animated.View
          style={[styles.container, { transform: [{ translateX }] }]}
          onLayout={handleFeedLayout}
          {...panHandlers}
        >
          {renderFeed()}
          {/* Agency accounts don't post tapes (their travellers do). */}
          {user?.role === 'agency' ? null : (
            <ReelsHeaderOverlay
              onPressPost={() =>
                requireAuth({ name: 'PostReel' }) && navigation.navigate('PostReel')
              }
            />
          )}
        </Animated.View>
      </View>
    </>
  );
}

function getStyles(colors) {
  return StyleSheet.create({
    backdrop: {
      flex: 1,
      backgroundColor: colors.background,
    },
    container: {
      flex: 1,
      backgroundColor: colors.reelTone.default,
      overflow: 'hidden',
    },
    loader: {
      flex: 1,
    },
  });
}
