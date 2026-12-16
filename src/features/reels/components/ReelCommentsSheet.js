import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  Animated,
  BackHandler,
  Dimensions,
  Easing,
  FlatList,
  ActivityIndicator,
  Pressable,
  TouchableOpacity,
  Keyboard,
  TextInput,
  Platform,
  StyleSheet,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { Send, X } from 'lucide-react-native';
import { useTheme } from '../../../hooks/useTheme';
import { useAuth } from '../../../hooks/useAuth';
import { SPACING, RADIUS, FONTS } from '../../../theme';
import { CommentAvatar } from './ReelCommentRow';
import ReelCommentThread from './ReelCommentThread';
import { Portal } from '../../../components/Portal';

const OPEN_MS = 260;
const CLOSE_MS = 200;
// The sheet covers the bottom 60% of the screen; the reel plays, shrunk, in
// the space above it. ReelItem uses this too, to know how small to make it.
export const COMMENTS_SHEET_SHARE = 0.6;
// Pull-down-to-close: let go after dragging this share of the sheet's height
// (or flick down faster than CLOSE_SPEED) and it closes; otherwise it springs back.
const CLOSE_DRAG_SHARE = 0.25;
const CLOSE_SPEED = 800; // pixels per second
// Android: the keyboard's real top edge may sit at most this far above what
// its reported height says (the navigation bar Android leaves out). Anything
// further off is treated as a bad reading and ignored.
const MAX_NAV_BAR = 80;
// While typing, the sheet shrinks to just the header, about one comment and
// the comment box (Instagram-style), so the reel stays visible above it.
const TYPING_SHEET_HEIGHT = 210;

/**
 * Comments bottom sheet, Instagram-style: slides up from the bottom while the
 * reel shrinks into the space above it and keeps playing (ReelItem does that
 * part, driven by the same `progress` value as this sheet).
 *
 * Drawn through a Portal (in the app's own window), not a <Modal>: on
 * Android a Modal is a separate window, which made the screen flick as the
 * hidden navigation bar briefly came back (see components/Portal).
 *
 * Closes on:
 *  - pulling it down: from the header any time, from the comment list only
 *    when the list is scrolled to the top comment (otherwise the pull just
 *    scrolls the list back up, so you reach the top first)
 *  - tapping anywhere above it (the shrunk reel)
 *  - the ✕, or Android's back button
 *
 * `progress` is an Animated.Value shared with ReelItem: 0 = closed, 1 = open.
 * Everything that moves (this sheet, the shrinking reel) follows it, so while
 * you drag the sheet down the reel grows back in step with your finger.
 *
 * `thread` is everything from useReelComments: the comments, the composer's
 * text, replying, liking, deleting, retrying and loading older comments.
 */
export default function ReelCommentsSheet({
  visible,
  thread,
  onClose,
  onOpenUser,
  progress,
  onTypingChange,
}) {
  const { colors } = useTheme();
  const { user: me } = useAuth(); // your photo, next to the comment box
  const styles = getStyles(colors);
  const insets = useSafeAreaInsets();
  const { height: screenHeight } = useWindowDimensions();
  const listRef = useRef(null);
  const inputRef = useRef(null);
  const { comments, commentText, setCommentText, replyTo, cancelReply } = thread;
  const canPost = commentText.trim().length > 0;
  const actions = { ...thread, onOpenUser };

  // How tall is the keyboard right now? (0 = hidden.) The sheet is lifted by
  // this much so the comment box sits right on top of the keyboard.
  //
  // We track it ourselves (instead of <KeyboardAvoidingView>) so it's easy to
  // see exactly how much room the sheet makes for the keyboard.
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  // Height of the full-screen box the sheet sits in (it reaches the very
  // bottom of the screen). Measured below; the screen height until then.
  const rootHeight = useRef(Dimensions.get('screen').height);
  // Is the cursor in OUR comment box? Only then do we make room for the
  // keyboard, so a stray keyboard event can never push the sheet up.
  const [inputFocused, setInputFocused] = useState(false);
  useEffect(() => {
    const ios = Platform.OS === 'ios';
    const show = Keyboard.addListener(ios ? 'keyboardWillShow' : 'keyboardDidShow', (e) =>
      setKeyboardHeight(ios ? e.endCoordinates.height : androidKeyboardCover(e.endCoordinates))
    );
    // On Android the reported `height` leaves out the navigation bar (it
    // assumes the app stops above it, but this app draws all the way down), so
    // the comment box ended up partly under the keyboard. `screenY` is where the
    // keyboard's top edge really is, so measure from the bottom of the screen
    // to that edge instead.
    const androidKeyboardCover = ({ height, screenY }) => {
      const fromTopEdge = rootHeight.current - screenY;
      const believable = fromTopEdge >= height && fromTopEdge <= height + MAX_NAV_BAR;
      return believable ? fromTopEdge : height;
    };
    const hide = Keyboard.addListener(ios ? 'keyboardWillHide' : 'keyboardDidHide', () =>
      setKeyboardHeight(0)
    );
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  const keyboardSpace = inputFocused ? keyboardHeight : 0;
  const keyboardOpen = keyboardSpace > 0;

  // The sheet's height in exact pixels: 60% of the screen normally, short
  // (TYPING_SHEET_HEIGHT) while typing. Never taller than the room left above
  // the keyboard (minus the status bar).
  const sheetHeight = Math.min(
    keyboardOpen ? TYPING_SHEET_HEIGHT : screenHeight * COMMENTS_SHEET_SHARE,
    screenHeight - keyboardSpace - insets.top - SPACING.lg
  );

  // Tell ReelItem where the sheet's top edge is while typing (null = not
  // typing), so it can shrink the reel into the space above.
  const typingTop = keyboardOpen ? rootHeight.current - keyboardSpace - sheetHeight : null;
  useEffect(() => {
    onTypingChange?.(typingTop);
  }, [typingTop, onTypingChange]);
  // How far the sheet moves between open and fully off screen.
  const travel = sheetHeight + keyboardSpace;

  // Is the comment list scrolled all the way up (showing the top comment)?
  // Only then does pulling down on the list close the sheet.
  const [listAtTop, setListAtTop] = useState(true);

  // Tapping "Reply" puts the cursor straight in the box.
  useEffect(() => {
    if (replyTo) inputRef.current?.focus();
  }, [replyTo]);

  // Open / close animation. `mounted` keeps the sheet drawn while it slides
  // away, then removes it.
  const [mounted, setMounted] = useState(visible);
  const ownSlide = useRef(new Animated.Value(0)).current;
  const slide = progress || ownSlide; // 0 = off screen, 1 = open
  const wasOpen = useRef(false);
  useEffect(() => {
    if (visible) {
      wasOpen.current = true;
      setMounted(true);
      Animated.timing(slide, {
        toValue: 1,
        duration: OPEN_MS,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start();
    } else if (wasOpen.current) {
      // Only when it was open (not for every reel that scrolls into view).
      wasOpen.current = false;
      Keyboard.dismiss();
      Animated.timing(slide, { toValue: 0, duration: CLOSE_MS, useNativeDriver: true }).start(
        ({ finished }) => finished && setMounted(false)
      );
    }
  }, [visible, slide]);

  // Android's back button closes the sheet (a Modal used to do this).
  useEffect(() => {
    if (!visible) return undefined;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      onClose();
      return true; // handled: don't also leave the screen
    });
    return () => sub.remove();
  }, [visible, onClose]);

  const close = () => {
    Keyboard.dismiss();
    onClose();
  };

  // Pull-down-to-close. `enabled` lets the list's copy switch off while the
  // list is scrolled down (then a downward pull scrolls the list instead).
  // runOnJS: the callbacks run as normal JS (not on the UI thread), so they
  // can use Animated and our functions directly.
  const pullDown = (enabled) =>
    Gesture.Pan()
      .runOnJS(true)
      .enabled(enabled)
      .activeOffsetY(10) // starts once the finger has moved 10px DOWN...
      .failOffsetY(-10) // ...and never when it moves up (that scrolls the list)
      .onStart(() => {
        slide.stopAnimation();
        Keyboard.dismiss();
      })
      .onUpdate((e) => {
        // Follow the finger: dragged 0px = fully open (1), dragged the whole
        // way = closed (0).
        const dragged = Math.max(0, e.translationY);
        slide.setValue(Math.max(0, 1 - dragged / travel));
      })
      .onEnd((e, success) => {
        const farEnough = e.translationY > travel * CLOSE_DRAG_SHARE;
        const fastEnough = e.velocityY > CLOSE_SPEED;
        if (success && (farEnough || fastEnough)) {
          close(); // the close animation carries on from where the finger left it
        } else {
          Animated.spring(slide, { toValue: 1, bounciness: 0, useNativeDriver: true }).start();
        }
      });
  const headerPull = pullDown(true);
  const listPull = pullDown(listAtTop);

  const handlePost = () => {
    // New comments go on top, so bring the list back up to show it.
    if (thread.handlePostComment()) listRef.current?.scrollToOffset({ offset: 0, animated: true });
  };

  if (!mounted) return null;

  const sheetY = slide.interpolate({
    inputRange: [0, 1],
    outputRange: [travel, 0], // starts just below the screen, slides up
  });

  return (
    <Portal>
      <View
        style={styles.modalRoot}
        onLayout={(e) => {
          rootHeight.current = e.nativeEvent.layout.height;
        }}
      >
        {/* An invisible layer over the WHOLE screen (the shrunk reel shows
            through it), so a tap anywhere outside the sheet closes it. */}
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={close}
          accessibilityRole="button"
          accessibilityLabel="Close comments"
        />

        {/* The sheet sits at the bottom (modalRoot pushes it down), lifted
            above the keyboard when you're typing. */}
        <Animated.View
          style={[
            styles.commentsSheet,
            {
              height: sheetHeight,
              marginBottom: keyboardSpace,
              transform: [{ translateY: sheetY }],
            },
          ]}
        >
          {/* Handle + header: pull down here to close, any time. */}
          <GestureDetector gesture={headerPull}>
            <View>
              <View style={styles.sheetHandle} />
              <View style={styles.sheetHeader}>
                <View style={{ width: 20 }} />
                <Text style={styles.sheetTitle}>Comments</Text>
                <TouchableOpacity
                  onPress={close}
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                  accessibilityRole="button"
                  accessibilityLabel="Close comments"
                >
                  <X size={20} color={colors.text} />
                </TouchableOpacity>
              </View>
            </View>
          </GestureDetector>

          {/* The comments: pull down here closes only at the top comment. */}
          <GestureDetector gesture={listPull}>
            <View style={styles.commentsList}>
              <FlatList
                ref={listRef}
                data={comments}
                keyExtractor={(c) => c.key}
                renderItem={({ item }) => <ReelCommentThread comment={item} actions={actions} />}
                style={styles.commentsList}
                contentContainerStyle={styles.commentsContent}
                keyboardShouldPersistTaps="handled"
                // Track whether we're at the top comment (see listAtTop).
                onScroll={(e) => setListAtTop(e.nativeEvent.contentOffset.y <= 1)}
                scrollEventThrottle={16}
                bounces={false}
                overScrollMode="never"
                // Older comments load as you near the end (cursor pages).
                onEndReached={thread.loadMore}
                onEndReachedThreshold={0.5}
                ListFooterComponent={
                  thread.loadingMore ? (
                    <ActivityIndicator style={styles.footer} color={colors.textMuted} />
                  ) : null
                }
                ListEmptyComponent={
                  thread.loading ? (
                    <ActivityIndicator style={styles.footer} color={colors.textMuted} />
                  ) : (
                    <View style={styles.emptyState}>
                      <Text style={styles.emptyTitle}>No comments yet</Text>
                      <Text style={styles.emptyText}>Start the conversation.</Text>
                    </View>
                  )
                }
              />
            </View>
          </GestureDetector>

          {replyTo && (
            <View style={styles.replyBar}>
              <Text style={styles.replyBarText} numberOfLines={1}>
                Replying to {replyTo.author}
              </Text>
              <TouchableOpacity
                onPress={cancelReply}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                accessibilityRole="button"
                accessibilityLabel="Cancel reply"
              >
                <X size={16} color={colors.textMuted} />
              </TouchableOpacity>
            </View>
          )}

          <View
            style={[
              styles.commentInputRow,
              { paddingBottom: keyboardOpen ? SPACING.sm : SPACING.sm + insets.bottom },
            ]}
          >
            <CommentAvatar uri={me?.avatar} />
            <TextInput
              ref={inputRef}
              style={styles.commentInput}
              value={commentText}
              onChangeText={setCommentText}
              placeholder={replyTo ? `Reply to ${replyTo.author}...` : 'Add a comment...'}
              placeholderTextColor={colors.textMuted}
              returnKeyType="send"
              onSubmitEditing={handlePost}
              onFocus={() => setInputFocused(true)}
              onBlur={() => setInputFocused(false)}
              submitBehavior="submit"
              maxLength={500}
            />
            <TouchableOpacity
              style={[styles.commentPostBtn, canPost && { backgroundColor: colors.ink }]}
              onPress={handlePost}
              disabled={!canPost}
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityLabel="Post comment"
            >
              <Send size={16} color={canPost ? colors.inkContrast : colors.textMuted} />
            </TouchableOpacity>
          </View>
        </Animated.View>
      </View>
    </Portal>
  );
}

function getStyles(colors) {
  return StyleSheet.create({
    modalRoot: {
      // The whole screen (drawn by the PortalHost). Note: absoluteFill, NOT
      // absoluteFillObject, which React Native 0.88 removed: spreading it gave
      // nothing, so this box shrank to the sheet's size and sat at the TOP.
      ...StyleSheet.absoluteFill,
      justifyContent: 'flex-end', // sheet at the BOTTOM of the screen
    },
    commentsSheet: {
      backgroundColor: colors.background,
      borderTopLeftRadius: RADIUS.lg,
      borderTopRightRadius: RADIUS.lg,
      overflow: 'hidden', // nothing inside can spill past the sheet's edges
      paddingTop: SPACING.sm,
      // height is set in pixels in the component (see sheetHeight)
    },
    sheetHandle: {
      width: 40,
      height: 4,
      borderRadius: 2,
      backgroundColor: colors.divider,
      alignSelf: 'center',
      marginBottom: SPACING.sm,
    },
    sheetHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingHorizontal: SPACING.lg,
      paddingBottom: SPACING.sm,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: colors.divider,
    },
    sheetTitle: {
      ...FONTS.heading,
      fontSize: 14,
      lineHeight: 19,
      color: colors.ink,
    },
    commentsList: {
      flex: 1, // fills the sheet between the header and the comment box, scrolls inside
    },
    commentsContent: {
      paddingHorizontal: SPACING.lg,
      paddingVertical: SPACING.sm,
    },
    footer: { paddingVertical: SPACING.md },
    replyBar: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: SPACING.lg,
      paddingVertical: SPACING.xs + 2,
      backgroundColor: colors.surfaceMuted,
    },
    replyBarText: {
      ...FONTS.body,
      fontSize: 12,
      lineHeight: 16,
      color: colors.textMuted,
      flexShrink: 1,
    },
    emptyState: {
      alignItems: 'center',
      paddingVertical: SPACING.xl,
    },
    emptyTitle: {
      ...FONTS.heading,
      fontSize: 14,
      lineHeight: 19,
      color: colors.ink,
    },
    emptyText: {
      ...FONTS.body,
      fontSize: 14,
      lineHeight: 19,
      color: colors.textMuted,
      marginTop: SPACING.xs,
    },
    commentInputRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: SPACING.sm,
      paddingHorizontal: SPACING.md,
      paddingTop: SPACING.sm,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: colors.divider,
      backgroundColor: colors.background,
    },
    commentInput: {
      flex: 1,
      backgroundColor: colors.surfaceMuted,
      borderRadius: RADIUS.pill,
      paddingHorizontal: SPACING.md,
      paddingVertical: SPACING.sm + 2,
      ...FONTS.body,
      fontSize: 14,
      color: colors.ink,
    },
    commentPostBtn: {
      width: 38,
      height: 38,
      borderRadius: 19,
      justifyContent: 'center',
      alignItems: 'center',
    },
  });
}
