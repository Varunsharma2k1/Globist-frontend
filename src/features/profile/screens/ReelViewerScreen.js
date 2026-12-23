import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  FlatList,
  TouchableOpacity,
  PixelRatio,
  StyleSheet,
  Text,
  Keyboard,
  TextInput,
} from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import { ArrowLeft } from 'lucide-react-native';
import ReelItem from '../../reels/components/ReelItem';
import { withoutRemoved, useRemovedReels } from '../../reels/removedReels';
import ReelLoadingSkeleton from '../../reels/components/ReelLoadingSkeleton';
import StackTabBar from '../../../navigation/StackTabBar';
import { useReelBooking } from '../../reels/hooks/useReelBooking';
import { useAuth } from '../../../hooks/useAuth';
import { useOpenProfile } from '../../../hooks/useOpenProfile';
import { useTheme } from '../../../hooks/useTheme';
import { useTopInset } from '../../../hooks/useTopInset';
import { useInfiniteReelPaging } from '../../reels/hooks/useInfiniteReelPaging';
import { useReelPlayerPool } from '../../reels/hooks/useReelPlayerPool';
import { getReelById } from '../../../api/home';
import { getReelsPage } from '../../../api/reels';

/**
 * Full-screen player for the reels opened from My Posts. Starts at the tapped
 * reel and swipes vertically in an endless loop, like the main reels feed.
 * Params: { reels, startIndex } or { reelId, thumb? } (one tape, loaded here;
 * `thumb` shows under placeholder shapes while it loads). A tape opened by
 * id (from a notification, Home…) is followed by the reels feed, so you can
 * keep swiping like on Instagram.
 */
export default function ReelViewerScreen({ navigation, route }) {
  const { reelId, thumb } = route.params || {};
  const { colors } = useTheme();
  const topInset = useTopInset();
  const [state, setState] = useState({ reel: null, failed: false });
  useEffect(() => {
    if (!reelId) return undefined;
    let alive = true;
    getReelById(reelId)
      .then((reel) => alive && setState({ reel, failed: false }))
      .catch(() => alive && setState({ reel: null, failed: true }));
    return () => {
      alive = false;
    };
  }, [reelId]);
  const feed = useMoreReelsAfter(state.reel);
  if (!reelId) return <ReelPager navigation={navigation} {...route.params} />;
  // Show the tape the moment it has loaded: don't wait for the feed. The
  // reels after it are added below when they arrive (the list grows without
  // moving the reel you're watching, see useInfiniteReelPaging's loop:false).
  // Its video may already be downloading (prefetched from a chat card).
  // Meanwhile: the thumbnail + placeholder shapes below.
  if (state.reel) {
    return (
      <ReelPager
        navigation={navigation}
        reels={feed.reels}
        startIndex={0}
        loop={false} // a growing list, not an endless repeat
        onNearEnd={feed.loadMore}
      />
    );
  }
  return (
    <>
      <View style={[styles.container, styles.center, { backgroundColor: colors.reelTone.default }]}>
        {state.failed ? (
          <Text style={styles.note}>This tape isn’t available anymore.</Text>
        ) : (
          <ReelLoadingSkeleton thumb={thumb} background={colors.reelTone.default} />
        )}
        <TouchableOpacity
          style={[styles.back, { top: topInset + 8 }]}
          onPress={() => navigation.goBack()}
          accessibilityLabel="Back"
        >
          <ArrowLeft size={22} color="#FFFFFF" />
        </TouchableOpacity>
      </View>
      <StackTabBar onVideo />
    </>
  );
}

/**
 * The tape you opened, then the reels feed after it, one page at a time:
 * swipe up past it and you keep going, like Instagram. The tape itself is
 * never repeated in the feed. `loadMore()` fetches the next page; it's safe
 * to call often (it does nothing while a page is loading or at the end).
 */
function useMoreReelsAfter(firstReel) {
  const [more, setMore] = useState([]);
  const [ready, setReady] = useState(false); // first page arrived (or failed)
  const page = useRef({ cursor: null, hasMore: true, loading: false, uniqueCount: 0 });

  const loadMore = useCallback(async () => {
    const p = page.current;
    if (!firstReel || p.loading) return;
    // The feed has run out: start over from the opened tape, so swiping
    // never hits a dead end (like the Reels tab's loop). The repeats are
    // appended below, so the reel you're watching doesn't jump.
    if (!p.hasMore) {
      setMore((prev) => {
        const unique = prev.slice(0, p.uniqueCount);
        return unique.length ? [...prev, firstReel, ...unique] : prev;
      });
      return;
    }
    p.loading = true;
    try {
      const { reels, nextCursor, hasMore } = await getReelsPage(p.cursor || undefined);
      p.cursor = nextCursor;
      p.hasMore = hasMore && Boolean(nextCursor);
      setMore((prev) => {
        const seen = new Set([firstReel._id, ...prev.map((r) => r._id)]);
        const next = [...prev, ...reels.filter((r) => !seen.has(r._id))];
        p.uniqueCount = next.length; // how many distinct reels (before any repeats)
        return next;
      });
    } catch {
      // Network hiccup: stop quietly; the next swipe near the end tries again.
    } finally {
      p.loading = false;
      setReady(true);
    }
  }, [firstReel]);

  // First page as soon as the tape is in, so the next reel is ready to swipe to.
  useEffect(() => {
    loadMore();
  }, [loadMore]);

  const reels = useMemo(() => (firstReel ? [firstReel, ...more] : []), [firstReel, more]);
  return { reels, loadMore, ready };
}

// Ask for the next page when this many reels are left (same as the Reels tab).
const LOAD_MORE_WHEN_LEFT = 3;

/**
 * @param {boolean} [loop=true] - repeat the list endlessly (profile grids);
 *   false = a plain list that can grow (`onNearEnd` loads more).
 */
function ReelPager({ navigation, reels: allReels = [], startIndex = 0, loop = true, onNearEnd }) {
  // Deleted tapes drop out; deleting the one you're watching takes you back.
  const removedVersion = useRemovedReels();
  const reels = useMemo(() => withoutRemoved(allReels), [allReels, removedVersion]); // eslint-disable-line react-hooks/exhaustive-deps
  const goBackAfterDelete = useCallback(() => navigation.goBack(), [navigation]);
  const topInset = useTopInset();
  const isFocused = useIsFocused();
  const { colors } = useTheme();
  const { user } = useAuth();
  const [height, setHeight] = useState(0);
  const [muted, setMuted] = useState(false);
  const openProfile = useOpenProfile();
  const { bookReel, pendingReelId } = useReelBooking(navigation, user?._id);

  // `multiple`: more than one reel to swipe through. `loops`: and it repeats.
  // A single tape just loops its own video.
  const multiple = reels.length > 1;
  const loops = loop && multiple;
  const paging = useInfiniteReelPaging(reels, height, startIndex, { loop: loops });
  const { activeIndex } = paging;
  const list = multiple ? paging.loopedReels : reels; // same as `reels` when not looping
  // Same preloading as the feed: this tape, the next 5 and the previous one.
  const playerFor = useReelPlayerPool(list, multiple ? activeIndex : 0);

  // Growing list: fetch the next page a few reels before the end.
  useEffect(() => {
    if (onNearEnd && activeIndex >= reels.length - LOAD_MORE_WHEN_LEFT) onNearEnd();
  }, [onNearEnd, activeIndex, reels.length]);

  const onLayout = (e) => {
    const measured = PixelRatio.roundToNearestPixel(e.nativeEvent.layout.height);
    // Typing a comment? Keep the reels the size they are: the keyboard shrinking
    // the window would resize them, jump to another reel and close the comments
    // (same as ReelsScreen).
    const typing = TextInput.State.currentlyFocusedInput() != null || Keyboard.isVisible();
    if (height > 0 && typing) return;
    if (measured > 0 && measured !== height) setHeight(measured);
  };

  // Stable handlers (useCallback): ReelItem is memoized, so with the same
  // functions every render, only the reels whose props really change (the
  // one leaving and the one arriving) re-render mid-swipe, not all of them.
  const toggleMute = useCallback(() => setMuted((v) => !v), []);
  const onCreatorPress = useCallback(
    (reel) =>
      openProfile({
        ...reel.user,
        creatorHandle: reel.creatorHandle,
        creatorTier: reel.creatorTier,
      }),
    [openProfile]
  );
  const onAgencyPress = useCallback(
    (agency) => agency && navigation.navigate('AgencyProfile', { agency }),
    [navigation]
  );

  const renderItem = ({ item, index }) => (
    <ReelItem
      reel={item}
      height={height}
      isActive={isFocused && (!multiple || index === activeIndex)}
      player={playerFor(index)}
      muted={muted}
      onToggleMute={toggleMute}
      onCreatorPress={onCreatorPress}
      onAgencyPress={onAgencyPress}
      onBookPress={bookReel}
      bookingPending={pendingReelId != null && pendingReelId === item._id}
      onDeleted={goBackAfterDelete}
    />
  );

  return (
    <>
      <View
        style={[styles.container, { backgroundColor: colors.reelTone.default }]}
        onLayout={onLayout}
      >
        {height > 0 && (
          <FlatList
            ref={paging.listRef}
            data={list}
            keyExtractor={(item, index) => `${item._id}-${index}`}
            renderItem={renderItem}
            style={{ height }}
            // One reel per swipe. "normal" deceleration (instead of the Reels
            // tab's "fast") lets the snap glide in and ease out, rather than
            // stopping abruptly on the next reel.
            snapToInterval={height}
            snapToAlignment="start"
            disableIntervalMomentum
            decelerationRate="normal"
            showsVerticalScrollIndicator={false}
            bounces={false}
            overScrollMode="never"
            initialScrollIndex={multiple ? paging.startIndex : 0}
            getItemLayout={paging.getItemLayout}
            onViewableItemsChanged={paging.onViewableItemsChanged}
            viewabilityConfig={paging.viewabilityConfig}
            onMomentumScrollEnd={loops ? paging.handleMomentumEnd : undefined}
            initialNumToRender={2}
            windowSize={3}
            // Keep the reels above and below attached even off screen (Android
            // detaches them by default). Detached, a video loses its picture, so the
            // next reel flashed its thumbnail when it slid in.
            removeClippedSubviews={false}
            maxToRenderPerBatch={2}
          />
        )}
        <TouchableOpacity
          style={[styles.back, { top: topInset + 8 }]}
          onPress={() => navigation.goBack()}
          accessibilityLabel="Back"
        >
          <ArrowLeft size={22} color="#FFFFFF" />
        </TouchableOpacity>
      </View>
      {/* The bottom tab bar stays, like Instagram (dark glass over video). */}
      <StackTabBar onVideo />
    </>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, overflow: 'hidden' },
  center: { alignItems: 'center', justifyContent: 'center' },
  note: { color: '#FFFFFF', fontSize: 15 },
  back: {
    position: 'absolute',
    left: 12,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0,0,0,0.4)',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
