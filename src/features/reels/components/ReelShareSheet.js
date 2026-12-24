import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  ScrollView,
  TouchableOpacity,
  Pressable,
  ActivityIndicator,
  Alert,
  Animated,
  Easing,
  BackHandler,
  Keyboard,
  Dimensions,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Reanimated, {
  FadeIn,
  FadeOut,
  LinearTransition,
  LayoutAnimationConfig,
} from 'react-native-reanimated';
import { Search } from 'lucide-react-native';
import { useTheme } from '../../../hooks/useTheme';
import { SPACING } from '../../../theme';
import { shareReel } from '../../../api/chat';
import { useAuth } from '../../../hooks/useAuth';
import * as cache from '../../chat/shareTargetsCache';
import { useKeyboardHeight } from '../hooks/useKeyboardHeight';
import { ShareTargetCell } from './ShareSheetParts';
import ShareAppsRow from './ShareAppsRow';
import { getStyles } from './shareSheetStyles';
import { Portal } from '../../../components/Portal';
import { WRITING_INPUT } from '../../../components/writingInput';
import { GestureDetector } from 'react-native-gesture-handler';
import { useSheetDrag } from '../../../hooks/useSheetDrag';

const MAX_PICKS = 15; // the server's limit per share
const SEARCH_DELAY_MS = 250; // wait for the user to stop typing before searching
const MAX_SHOWN = 90; // faces drawn at once (search narrows it down anyway)

// How grid rows animate while searching (Instagram-like: quick and soft).
// New face: fades in. Gone face: fades out. The rest: glide to their new spot.
const ROW_IN = FadeIn.duration(160);
const ROW_OUT = FadeOut.duration(120);
const ROW_MOVE = LinearTransition.duration(180);
const CLOSED_HEIGHT_SHARE = 0.72; // sheet height (share of the screen) with no keyboard
const OPEN_MS = 260;
const CLOSE_MS = 200;

const newClientId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

/**
 * "Send to" sheet for a tape, Instagram-style:
 *
 *   ┌──────────────────────────────┐
 *   │ [🔍 Search              ]    │
 *   │  (◯)     (◯)     (◯)         │  ← recent chats, then people you
 *   │  Ravi    Goa trip Zoya       │    follow / who follow you
 *   │  …                           │
 *   ├──────────────────────────────┤
 *   │ (WA) (IG) (🔗) (M) (💬) (✈) → │  ← apps, scroll sideways
 *   │   — or, once someone's picked —
 *   │ [Write a message…]           │
 *   │ [          Send           ]  │
 *   └──────────────────────────────┘
 *
 * Also used for trips and stays: pass `send(payload)` instead of `reel`
 * (see useListingShare). Group plan chats are in the grid like any chat.
 *
 * Tap a face to pick it (blue tick), tap again to unpick. Picks are kept
 * while you search. Send posts the tape into every picked chat at once,
 * closes the sheet, and `onSent(count)` shows the "Sent" toast.
 *
 * Keyboard: like Instagram, the sheet fills the space above the keyboard,
 * with "Write a message…" and Send sitting right on top of it and the
 * people grid still visible above them.
 *
 * It's drawn through a Portal (inside the app's own window), NOT a <Modal>.
 * On Android a Modal is a separate window that the system slides around by
 * itself when the keyboard opens, so any lift we added came on top of
 * that (sheet flew off the screen) or was missing (Send under the keyboard).
 * In our own window nothing moves behind our back: we measure the keyboard
 * (useKeyboardHeight, same maths as the comments sheet) and set the
 * sheet's height and lift exactly.
 */
export default function ReelShareSheet({ visible, reel, send: sendItem, onClose, onSent, onApp }) {
  const { colors } = useTheme();
  const styles = useMemo(() => getStyles(colors), [colors]); // same object each render: cells stay memoised
  const insets = useSafeAreaInsets();
  const { height: screenHeight } = useWindowDimensions();
  // Height of the full-screen box the sheet sits in (measured below).
  const rootHeight = useRef(Dimensions.get('screen').height);
  const keyboard = useKeyboardHeight(rootHeight); // how much the keyboard covers, from the bottom
  const keyboardOpen = keyboard > 0;

  // Open / close: slide up from below; stay drawn while sliding away.
  const [mounted, setMounted] = useState(visible);
  const visibleRef = useRef(visible); // the latest `visible`, for the close callback
  visibleRef.current = visible;
  const slide = useRef(new Animated.Value(0)).current; // 0 = off screen, 1 = open
  useEffect(() => {
    if (visible) {
      setMounted(true);
      Animated.timing(slide, {
        toValue: 1,
        duration: OPEN_MS,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start();
    } else {
      Keyboard.dismiss();
      // Remove the sheet once it has slid away, EVEN IF the animation was
      // interrupted (keyboard closing, a drag…). It used to wait for
      // `finished`, and an interrupted close left an invisible full-screen
      // layer on top that swallowed every touch: the reels froze.
      // (Not if it was reopened meanwhile.)
      Animated.timing(slide, { toValue: 0, duration: CLOSE_MS, useNativeDriver: true }).start(
        () => !visibleRef.current && setMounted(false)
      );
    }
  }, [visible, slide]);

  // Android's back button closes the sheet (a Modal used to do this for us).
  useEffect(() => {
    if (!visible) return undefined;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      onClose();
      return true; // handled: don't also leave the screen
    });
    return () => sub.remove();
  }, [visible, onClose]);

  const { user } = useAuth();
  const meId = user?._id ? String(user._id) : null;

  const [query, setQuery] = useState('');
  // The whole "send to" list, from the shared cache (instant on open).
  const [all, setAll] = useState(() => (meId ? cache.getCached(meId) || [] : []));
  const [fetching, setFetching] = useState(false);
  // Bumped when a server search adds people to the pool (redraws the grid).
  const [poolVersion, setPoolVersion] = useState(0);
  // A server search for what's typed is still on its way (see below).
  const [searchingServer, setSearchingServer] = useState(false);
  const [picked, setPicked] = useState({}); // key → target
  // Is the grid scrolled all the way up? Only then does pulling down on it
  // close the sheet (see pullDown below).
  const [gridAtTop, setGridAtTop] = useState(true);
  const [note, setNote] = useState('');
  const [sending, setSending] = useState(false);
  const clientIdRef = useRef(null);

  // Fresh start every time the sheet opens.
  useEffect(() => {
    if (!visible) return;
    setQuery('');
    setGridAtTop(true);
    setPicked({});
    setNote('');
    setSending(false);
    clientIdRef.current = newClientId(); // one per share, so a retry can't post twice
  }, [visible]);

  // On open: show the saved list at once, and refresh it in the background
  // only if it's old (the cache decides). New lists arrive via subscribe.
  useEffect(() => {
    if (!visible || !meId) return undefined;
    const cached = cache.getCached(meId);
    if (cached) setAll(cached);
    // A newer list while the sheet is open: add anyone new, but don't
    // reorder what's on screen (no visible reshuffle). The exact order shows
    // next time the sheet opens (it reads the cache again, above).
    const unsubscribe = cache.subscribe(
      (list) => list && setAll((shown) => cache.mergeKeepingOrder(shown, list))
    );
    if (cache.isStale(meId)) {
      setFetching(!cached); // spinner only when there's nothing to show yet
      cache
        .load(meId)
        .catch(() => {})
        .finally(() => setFetching(false));
    }
    return unsubscribe;
  }, [visible, meId]);

  // Search, Instagram-style (details in shareTargetsCache.js):
  //  - every letter filters what we have INSTANTLY: no request, no wait;
  //  - only when the saved list may be missing people does the server get
  //    asked, after a short pause in typing, and what it finds is ADDED;
  //    rows never disappear and come back, so nothing flickers;
  //  - rows fade in/out and glide into place (see the grid below).
  const trimmed = query.trim();
  useEffect(() => {
    setSearchingServer(false);
    if (!visible || !meId || !cache.needsServerSearch(meId, trimmed)) return undefined;
    let alive = true;
    setSearchingServer(true);
    const timer = setTimeout(() => {
      cache.searchServer(meId, trimmed).then(() => {
        // Even if the text changed meanwhile: what was found may match it.
        setPoolVersion((v) => v + 1);
        if (alive) setSearchingServer(false);
      });
    }, SEARCH_DELAY_MS);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [visible, meId, trimmed, all.length]);

  const targets = useMemo(() => {
    if (!trimmed) return all;
    // What we have + everyone earlier searches found, filtered by name…
    const seen = new Set(all.map((t) => t.key));
    const extra = cache.searchPool(meId).filter((t) => !seen.has(t.key));
    const shown = cache.filterByName([...all, ...extra], trimmed);
    // …plus anyone the server matched by username for exactly this text.
    const shownKeys = new Set(shown.map((t) => t.key));
    const byUsername = cache.serverMatches(meId, trimmed).filter((t) => !shownKeys.has(t.key));
    return [...shown, ...byUsername].slice(0, MAX_SHOWN);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- poolVersion: the pool grew
  }, [all, trimmed, meId, poolVersion]);
  const loading = fetching && !all.length;

  const pickedList = Object.values(picked);

  // Stable (useCallback), so the memoised grid cells don't all redraw on each pick.
  const togglePick = useCallback((target) => {
    setPicked((prev) => {
      if (prev[target.key]) {
        const next = { ...prev };
        delete next[target.key];
        return next;
      }
      if (Object.keys(prev).length >= MAX_PICKS) {
        Alert.alert(`You can send to up to ${MAX_PICKS} at once`);
        return prev;
      }
      return { ...prev, [target.key]: target };
    });
  }, []);

  const send = async () => {
    if (!pickedList.length || sending) return;
    setSending(true);
    try {
      // Existing chats go by conversation id; people we haven't chatted with yet by user id.
      const payload = {
        conversationIds: pickedList.filter((t) => t.conversationId).map((t) => t.conversationId),
        userIds: pickedList.filter((t) => !t.conversationId).map((t) => t.userId),
        text: note.trim() || undefined,
        clientId: clientIdRef.current,
      };
      // A trip or a stay brings its own `send`; a tape uses the tape share.
      const res = sendItem ? await sendItem(payload) : await shareReel(reel._id, payload);
      setSending(false);
      if (res.failed.length) {
        Alert.alert(
          res.sent.length ? 'Sent to some, not all' : 'Not sent',
          res.failed[0].reason || 'Something went wrong. Try again.'
        );
      }
      if (res.sent.length) {
        // Those chats are now the most recent: move them to the front on the
        // phone right away, then fetch the server's exact order quietly in
        // the background (the sheet is closing, so nothing jumps on screen).
        cache.moveToFront(meId, pickedList);
        cache.load(meId, { force: true }).catch(() => {});
        onClose(); // close at once; the "Sent" toast shows on the tape
        onSent?.(res.sent.length);
      }
    } catch (e) {
      setSending(false);
      Alert.alert('Not sent', e?.response?.data?.message || 'Check your connection and try again.');
    }
  };

  // An app outside TripTape: close our sheet first so the two don't overlap.
  const pickApp = (key) => {
    onClose();
    setTimeout(() => onApp(key), 250);
  };

  const emptyText = query
    ? `No one called “${trimmed}”`
    : 'No one to send to yet.\nFollow people to share with them.';

  // The sheet's exact height: 72% of the screen normally; with the keyboard
  // up, all the room between the status bar and the keyboard.
  const sheetHeight = keyboardOpen
    ? rootHeight.current - keyboard - insets.top - SPACING.sm
    : screenHeight * CLOSED_HEIGHT_SHARE;
  const sheetY = slide.interpolate({
    inputRange: [0, 1],
    outputRange: [sheetHeight + keyboard, 0],
  });
  const searching = keyboardOpen && !pickedList.length; // hide the apps row while searching

  // Pull down anywhere on the sheet to close it, following the finger
  // (shared with the comments sheet, see useSheetDrag). The grid only
  // takes part while it's scrolled to the top; further down, a downward
  // pull scrolls the grid instead.
  const pullDown = useSheetDrag({ slide, travel: sheetHeight + keyboard, onClose });
  const topPull = pullDown('top'); // grabber + search bar
  const gridPull = pullDown('grid', gridAtTop || !targets.length);
  const bottomPull = pullDown('bottom'); // apps row / message + Send

  if (!mounted) return null;

  return (
    <Portal>
      <View
        style={styles.root}
        // Closing (sliding away): let every touch through to the reel
        // underneath, so the screen never feels frozen.
        pointerEvents={visible ? 'auto' : 'none'}
        onLayout={(e) => {
          rootHeight.current = e.nativeEvent.layout.height;
        }}
      >
        {/* Dim layer over the whole screen: tap outside the sheet to close. */}
        <Animated.View style={[styles.backdrop, { opacity: slide }]}>
          <Pressable style={styles.fill} onPress={onClose} accessibilityLabel="Close" />
        </Animated.View>

        {/* At the bottom of the screen, lifted exactly above the keyboard. */}
        <Animated.View
          style={[
            styles.sheet,
            { height: sheetHeight, marginBottom: keyboard, transform: [{ translateY: sheetY }] },
          ]}
        >
          {/* Grabber + search: pull down here closes the sheet, any time.
              (A tap still goes to the search box: a drag only starts once
              the finger moves 8px down.) */}
          <GestureDetector gesture={topPull}>
            <View>
              <View style={styles.grabber} />

              <View style={styles.searchBox}>
                <Search size={20} color={colors.textMuted} />
                <TextInput
                  style={styles.searchInput}
                  value={query}
                  onChangeText={setQuery}
                  placeholder="Search"
                  placeholderTextColor={colors.textMuted}
                  autoCorrect={false}
                  returnKeyType="search"
                />
              </View>
            </View>
          </GestureDetector>

          {/* Grid of people and chats.
              A plain ScrollView (not FlatList) so every face can animate:
              FlatList can't animate rows in a multi-column grid. Fine here,
              because at most MAX_SHOWN faces are drawn. LayoutAnimationConfig
              skips the fade-in when the sheet first opens: only changes
              while searching animate. */}
          <GestureDetector gesture={gridPull}>
            <View style={styles.list}>
              {loading && !targets.length ? (
                <View style={styles.center}>
                  <ActivityIndicator color={colors.ink} />
                </View>
              ) : !targets.length ? (
                <Reanimated.View entering={ROW_IN} style={styles.center}>
                  {searchingServer ? (
                    // Still asking the server: don't say "No one" yet.
                    <ActivityIndicator color={colors.textMuted} />
                  ) : (
                    <Text style={styles.empty}>{emptyText}</Text>
                  )}
                </Reanimated.View>
              ) : (
                <ScrollView
                  style={styles.list} // takes the space left, so Send is never pushed out
                  contentContainerStyle={[styles.grid, styles.gridWrap]}
                  keyboardShouldPersistTaps="handled"
                  keyboardDismissMode="on-drag"
                  // Track whether the grid is at the top (see gridAtTop).
                  onScroll={(e) => setGridAtTop(e.nativeEvent.contentOffset.y <= 1)}
                  scrollEventThrottle={16}
                  // No bounce/glow at the top: a downward pull there moves the sheet.
                  bounces={false}
                  overScrollMode="never"
                >
                  <LayoutAnimationConfig skipEntering>
                    {targets.map((item) => (
                      <Reanimated.View
                        key={item.key}
                        style={styles.gridCell}
                        entering={ROW_IN}
                        exiting={ROW_OUT}
                        layout={ROW_MOVE}
                      >
                        <ShareTargetCell
                          target={item}
                          picked={Boolean(picked[item.key])}
                          onToggle={togglePick}
                          styles={styles}
                        />
                      </Reanimated.View>
                    ))}
                  </LayoutAnimationConfig>
                </ScrollView>
              )}
            </View>
          </GestureDetector>

          {/* Bottom: apps row, or note + Send once someone's picked */}
          {searching ? null : (
            <GestureDetector gesture={bottomPull}>
              <View
                style={[
                  styles.bottom,
                  { paddingBottom: (keyboardOpen ? 0 : insets.bottom) + SPACING.sm },
                ]}
              >
                {pickedList.length ? (
                  <View style={styles.composeArea}>
                    <TextInput
                      {...WRITING_INPUT} // keyboard autocorrect (Gboard too)
                      style={styles.noteInput}
                      value={note}
                      onChangeText={setNote}
                      placeholder="Write a message…"
                      placeholderTextColor={colors.textMuted}
                      maxLength={1000}
                    />
                    <TouchableOpacity
                      style={[styles.sendBtn, sending && { opacity: 0.8 }]}
                      onPress={send}
                      disabled={sending}
                      activeOpacity={0.8}
                      accessibilityRole="button"
                    >
                      {sending ? (
                        <ActivityIndicator color="#FFFFFF" />
                      ) : (
                        <Text style={styles.sendText}>
                          {pickedList.length > 1
                            ? `Send separately (${pickedList.length})`
                            : 'Send'}
                        </Text>
                      )}
                    </TouchableOpacity>
                  </View>
                ) : (
                  <ShareAppsRow onPick={pickApp} />
                )}
              </View>
            </GestureDetector>
          )}
        </Animated.View>
      </View>
    </Portal>
  );
}
