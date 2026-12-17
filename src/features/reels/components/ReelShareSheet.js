import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  FlatList,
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
import { Search } from 'lucide-react-native';
import { useTheme } from '../../../hooks/useTheme';
import { SPACING } from '../../../theme';
import { getShareTargets, shareReel } from '../../../api/chat';
import { useAuth } from '../../../hooks/useAuth';
import * as cache from '../../chat/shareTargetsCache';
import { useKeyboardHeight } from '../hooks/useKeyboardHeight';
import { ShareTargetCell } from './ShareSheetParts';
import ShareAppsRow from './ShareAppsRow';
import { getStyles } from './shareSheetStyles';
import { Portal } from '../../../components/Portal';

const MAX_PICKS = 15; // the server's limit per share
const SEARCH_DELAY_MS = 250; // wait for the user to stop typing before searching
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
export default function ReelShareSheet({ visible, reel, onClose, onSent, onApp }) {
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
      Animated.timing(slide, { toValue: 0, duration: CLOSE_MS, useNativeDriver: true }).start(
        ({ finished }) => finished && setMounted(false)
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
  // Extra matches from the server for the current search (see below), or null.
  const [serverHits, setServerHits] = useState(null);
  const [picked, setPicked] = useState({}); // key → target
  const [note, setNote] = useState('');
  const [sending, setSending] = useState(false);
  const clientIdRef = useRef(null);

  // Fresh start every time the sheet opens.
  useEffect(() => {
    if (!visible) return;
    setQuery('');
    setServerHits(null);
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
    const unsubscribe = cache.subscribe((list) => list && setAll(list));
    if (cache.isStale(meId)) {
      setFetching(!cached); // spinner only when there's nothing to show yet
      cache
        .load(meId)
        .catch(() => {})
        .finally(() => setFetching(false));
    }
    return unsubscribe;
  }, [visible, meId]);

  // Search: filtering the saved list is instant. Only if that list was cut
  // short by the server's limit might someone be missing, so then we also
  // ask the server (after a short pause in typing) and add what it finds.
  const trimmed = query.trim();
  useEffect(() => {
    setServerHits(null);
    if (!visible || !trimmed || all.length < cache.SERVER_LIMIT) return undefined;
    let alive = true;
    const timer = setTimeout(() => {
      getShareTargets(trimmed)
        .then((list) => alive && setServerHits(list))
        .catch(() => {});
    }, SEARCH_DELAY_MS);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [visible, trimmed, all.length]);

  const targets = useMemo(() => {
    const local = cache.filterByName(all, trimmed);
    if (!serverHits) return local;
    const seen = new Set(local.map((t) => t.key));
    return [...local, ...serverHits.filter((t) => !seen.has(t.key))];
  }, [all, trimmed, serverHits]);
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
      const res = await shareReel(reel._id, {
        conversationIds: pickedList.filter((t) => t.conversationId).map((t) => t.conversationId),
        userIds: pickedList.filter((t) => !t.conversationId).map((t) => t.userId),
        text: note.trim() || undefined,
        clientId: clientIdRef.current,
      });
      setSending(false);
      if (res.failed.length) {
        Alert.alert(
          res.sent.length ? 'Sent to some, not all' : 'Not sent',
          res.failed[0].reason || 'Something went wrong. Try again.'
        );
      }
      if (res.sent.length) {
        cache.markStale(); // recent chats changed order: refresh on next open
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

  const renderTarget = ({ item }) => (
    <ShareTargetCell
      target={item}
      picked={Boolean(picked[item.key])}
      onToggle={togglePick}
      styles={styles}
    />
  );

  const emptyText = query
    ? `No one called “${query.trim()}”`
    : 'No one to send to yet.\nFollow people to share tapes with them.';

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

  if (!mounted) return null;

  return (
    <Portal>
      <View
        style={styles.root}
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
          <View style={styles.grabber} />

          {/* Search */}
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

          {/* Grid of people and chats */}
          {loading && !targets.length ? (
            <View style={styles.center}>
              <ActivityIndicator color={colors.ink} />
            </View>
          ) : !targets.length ? (
            <View style={styles.center}>
              <Text style={styles.empty}>{emptyText}</Text>
            </View>
          ) : (
            <FlatList
              data={targets}
              keyExtractor={(t) => t.key}
              renderItem={renderTarget}
              numColumns={3}
              contentContainerStyle={styles.grid}
              keyboardShouldPersistTaps="handled"
              extraData={picked}
              style={styles.list} // takes the space left, so Send is never pushed out
            />
          )}

          {/* Bottom: apps row, or note + Send once someone's picked */}
          {searching ? null : (
            <View
              style={[
                styles.bottom,
                { paddingBottom: (keyboardOpen ? 0 : insets.bottom) + SPACING.sm },
              ]}
            >
              {pickedList.length ? (
                <View style={styles.composeArea}>
                  <TextInput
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
                        {pickedList.length > 1 ? `Send separately (${pickedList.length})` : 'Send'}
                      </Text>
                    )}
                  </TouchableOpacity>
                </View>
              ) : (
                <ShareAppsRow onPick={pickApp} />
              )}
            </View>
          )}
        </Animated.View>
      </View>
    </Portal>
  );
}
