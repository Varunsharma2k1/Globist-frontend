import React, { useEffect, useRef } from 'react';
import { View, Text, Pressable, Animated, StyleSheet } from 'react-native';
import { SPACING, FONTS } from '../../../theme';
import { formatCount } from '../utils/reelFormat';
import { HeartIcon, CommentIcon, ShareIcon, MoreIcon } from './ReelIcons';

export const LIKE_COLOR = '#FF3B5C';

// Each button is a fixed box, bigger than its icon, so a tap anywhere on or
// near the icon (or its number) counts. HIT_SLOP adds a little more around it.
const BUTTON_WIDTH = 60;
const HIT_SLOP = { top: 4, bottom: 4, left: 10, right: 10 };
const PRESSED_SCALE = 0.86; // quick shrink while the finger is down

/**
 * One rail button: icon + optional count, all of it tappable.
 * The icon ignores touches itself (pointerEvents="none"), so on Android the
 * SVG can't swallow a tap meant for the button.
 */
function RailButton({ onPress, label, selected, count, children }) {
  return (
    <Pressable
      onPress={onPress}
      hitSlop={HIT_SLOP}
      style={styles.button}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={selected === undefined ? undefined : { selected }}
    >
      {({ pressed }) => (
        <View style={[styles.inner, pressed && styles.pressed]} pointerEvents="none">
          {children}
          {count !== undefined ? <Text style={styles.count}>{count}</Text> : null}
        </View>
      )}
    </Pressable>
  );
}

/**
 * Right-side actions rail — like, comment, share, more. Laid out in normal
 * flow (not absolutely positioned) next to the caption, so on short screens
 * the two can never overlap each other or the booking bar.
 */
export default function ReelActionsRail({
  liked,
  likes,
  commentCount,
  shares,
  onLike,
  onOpenComments,
  onShare,
  onMore,
  liftBy = 0, // extra space under the rail, so it sits at the same height on every tape
}) {
  const heartScale = useRef(new Animated.Value(1)).current;
  const wasLiked = useRef(liked);

  // Little "pop" whenever the reel becomes liked (tap or double-tap).
  useEffect(() => {
    if (liked && !wasLiked.current) {
      heartScale.setValue(0.6);
      Animated.spring(heartScale, {
        toValue: 1,
        friction: 3,
        tension: 160,
        useNativeDriver: true,
      }).start();
    }
    wasLiked.current = liked;
  }, [liked, heartScale]);

  return (
    <View style={[styles.rail, { marginBottom: liftBy }]}>
      <RailButton
        onPress={onLike}
        label={liked ? 'Unlike tape' : 'Like tape'}
        selected={liked}
        count={likes ? formatCount(likes) : 'Likes'}
      >
        <Animated.View style={{ transform: [{ scale: heartScale }] }}>
          <HeartIcon size={30} filled={liked} color={liked ? LIKE_COLOR : '#FFFFFF'} />
        </Animated.View>
      </RailButton>

      <RailButton onPress={onOpenComments} label="Open comments" count={formatCount(commentCount)}>
        <CommentIcon size={28} />
      </RailButton>

      <RailButton
        onPress={onShare}
        label="Share tape"
        count={shares ? formatCount(shares) : 'Share'}
      >
        <ShareIcon size={29} />
      </RailButton>

      <RailButton onPress={onMore} label="More options">
        <MoreIcon size={26} />
      </RailButton>
    </View>
  );
}

const styles = StyleSheet.create({
  rail: {
    alignItems: 'center',
    gap: SPACING.sm + 4, // the buttons' own padding adds the rest of the spacing
    paddingRight: SPACING.xs,
  },
  button: {
    width: BUTTON_WIDTH,
    paddingVertical: 6,
    alignItems: 'center',
  },
  inner: { alignItems: 'center' },
  pressed: { transform: [{ scale: PRESSED_SCALE }], opacity: 0.8 },
  // Instagram-style counts: white, 13 pt semi-bold, right under the icon.
  count: {
    ...FONTS.semibold,
    fontSize: 13,
    lineHeight: 17,
    color: '#FFFFFF',
    marginTop: 3,
    textShadowColor: 'rgba(0,0,0,0.4)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
});
