import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
  KeyboardAvoidingView,
  Keyboard,
  Platform,
  Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SendHorizontal, BadgeCheck, ImagePlus } from 'lucide-react-native';
import * as ImagePicker from 'expo-image-picker';
import Header from '../../../components/Header';
import { useTheme } from '../../../hooks/useTheme';
import { useChat } from '../../../hooks/useChat';
import { useOpenProfile } from '../../../hooks/useOpenProfile';
import { useSettings } from '../../../hooks/useSettings';
import { prefetchReel } from '../../reels/reelPrefetch';
import * as messageCache from '../messageCache';
import { absoluteMediaUrl } from '../../../utils/mediaUrl';
import { SPACING } from '../../../theme';
import { getStyles } from '../styles';
import MessageBubble from '../components/MessageBubble';
import { getMessages, messageCursor, startConversation, deleteMessage } from '../../../api/chat';
import { getPlan } from '../../../api/plans';
import { partnerLine } from '../../../utils/businessKind';
import { WRITING_INPUT } from '../../../components/writingInput';
import { uploadChatPhoto } from '../../../api/media';
import PostPhotoViewer from '../../communities/components/PostPhotoViewer';

const MAX_PHOTOS_AT_ONCE = 5;

/** The list after a delete: wiped in place (for everyone) or removed (for me). */
function applyDelete(list, messageId, forEveryone) {
  const id = String(messageId);
  if (!forEveryone) return list.filter((m) => String(m._id) !== id);
  return list.map((m) =>
    String(m._id) === id
      ? {
          _id: m._id,
          sender: m.sender,
          conversation: m.conversation,
          createdAt: m.createdAt,
          clientId: m.clientId,
          kind: 'text',
          text: '',
          deleted: true,
        }
      : m
  );
}

const PAGE = 30;
const sameId = (a, b) => String(a) === String(b);
const showDayBreak = (m, older) =>
  !older || new Date(older.createdAt).toDateString() !== new Date(m.createdAt).toDateString();

/**
 * One 1:1 thread. Route params, either:
 *   { conversation }            — opened from the inbox
 *   { userId | agencyId, title } — opened from a profile; finds or creates it
 *
 * Messages are kept newest-first for an inverted FlatList. Sends are
 * optimistic: a bubble with the client id shows immediately and is replaced
 * by the server copy (matched on clientId) when it's acknowledged or arrives
 * over the socket — whichever comes first.
 */
/**
 * The chat we already have with the person/agency a profile opened, from
 * the inbox list, or null (then the server finds or creates it).
 */
function findExistingChat(conversations, { userId, agencyId }) {
  if (agencyId) return conversations.find((c) => sameId(c.agency?._id, agencyId)) || null;
  if (userId) {
    return conversations.find((c) => c.kind !== 'group' && sameId(c.other?._id, userId)) || null;
  }
  return null;
}

// A shared tape counts as "on screen" once half its card is visible.
const REEL_VIEWABILITY = { itemVisiblePercentThreshold: 50 };

export default function ChatThreadScreen({ route, navigation }) {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const insets = useSafeAreaInsets();
  const chat = useChat();
  const openPerson = useOpenProfile();
  const { userId, subscribe, sendMessage, markRead, sendTyping, typing, online, connected } = chat;

  const params = route.params || {};
  // Opened from a profile: if we already chat with them, use that chat
  // straight away instead of asking the server for it first.
  const [conversation, setConversation] = useState(
    () => params.conversation || findExistingChat(chat.conversations, params)
  );
  const [startError, setStartError] = useState(null);
  // Saved messages (messageCache.js) show instantly; the latest page is
  // still fetched below and swapped in, like Instagram.
  const [cached] = useState(() => messageCache.getCached(conversation?._id));
  const [messages, setMessages] = useState(cached?.messages || []);
  const [loading, setLoading] = useState(!cached);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [hasMore, setHasMore] = useState(Boolean(cached?.hasMore));
  const [text, setText] = useState('');
  const [viewerPhoto, setViewerPhoto] = useState(null); // a photo open full screen
  // clientId → the uploaded photo ({ key, width, height }): a retry after a
  // failed SEND doesn't upload the file again.
  const uploadedPhotos = useRef(new Map());
  const typingSent = useRef(false);
  const typingTimer = useRef(null);
  const [keyboardOpen, setKeyboardOpen] = useState(false);

  useEffect(() => {
    const ios = Platform.OS === 'ios';
    const show = Keyboard.addListener(ios ? 'keyboardWillShow' : 'keyboardDidShow', () =>
      setKeyboardOpen(true)
    );
    const hide = Keyboard.addListener(ios ? 'keyboardWillHide' : 'keyboardDidHide', () =>
      setKeyboardOpen(false)
    );
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  const conversationId = conversation?._id ? String(conversation._id) : null;
  const live = chat.conversations.find((c) => sameId(c._id, conversationId));
  const other = live?.other || conversation?.other;
  // Group plan chats: names come from the plan (params.memberNames: id -> name).
  const isGroup = (live?.kind || conversation?.kind) === 'group';
  const groupPlanId = live?.plan || conversation?.plan;
  const [memberNames, setMemberNames] = useState(params.memberNames || {});
  useEffect(() => {
    // Opened from the inbox: look the names up from the plan once.
    if (!isGroup || params.memberNames || !groupPlanId) return;
    getPlan(groupPlanId)
      .then((p) =>
        setMemberNames(Object.fromEntries(p.members.map((m) => [String(m._id), m.name])))
      )
      .catch(() => {});
  }, [isGroup, groupPlanId, params.memberNames]);
  const otherLastReadAt = live?.otherLastReadAt || conversation?.otherLastReadAt;

  // Resolve the conversation when opened from a profile.
  useEffect(() => {
    if (conversation) return;
    let alive = true;
    startConversation({ userId: params.userId, agencyId: params.agencyId })
      .then((c) => {
        if (!alive) return;
        setConversation(c);
        chat.upsertConversation(c);
      })
      .catch((e) => alive && setStartError(e?.response?.data?.message || 'Could not open chat'));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Put the latest page (newest-first) on screen, keeping bubbles still
  // sending/failed, except ones the server already has (same clientId):
  // those are in `latest` now, and keeping both would show them twice.
  const showLatest = useCallback((latest) => {
    setMessages((prev) => {
      const saved = new Set(latest.map((m) => m.clientId).filter(Boolean));
      const pending = prev.filter((m) => m.status && !saved.has(m.clientId));
      return [...pending, ...latest];
    });
  }, []);

  const loadLatest = useCallback(async () => {
    if (!conversationId) return;
    try {
      // Already being downloaded (tapped the row, or the background
      // prefetch)? Wait for that instead of asking the server twice.
      const running = messageCache.pendingPrefetch(conversationId);
      if (running) {
        await running;
        const saved = messageCache.getCached(conversationId);
        if (saved) {
          showLatest(saved.messages);
          setHasMore(saved.hasMore);
          return;
        }
      }
      const res = await getMessages(conversationId, { limit: PAGE });
      showLatest(res.messages.slice().reverse()); // server sends oldest-first
      setHasMore(res.hasMore);
    } finally {
      setLoading(false);
    }
  }, [conversationId, showLatest]);

  useEffect(() => {
    loadLatest();
  }, [loadLatest]);

  // Keep the saved copy in step with what's on screen (sent and received
  // messages included), so next time this chat opens instantly and current.
  useEffect(() => {
    if (conversationId && !loading) messageCache.setCached(conversationId, messages, hasMore);
  }, [conversationId, messages, hasMore, loading]);

  useEffect(() => {
    if (conversationId) markRead(conversationId);
  }, [conversationId, markRead]);

  useEffect(() => {
    if (other?._id) chat.queryPresence([String(other._id)]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [other?._id, connected]);

  // Live events for this thread.
  useEffect(() => {
    if (!conversationId) return undefined;
    return subscribe((evt) => {
      if (evt.type === 'reconnect') return loadLatest();
      if (evt.type === 'deleted' && sameId(evt.conversationId, conversationId)) {
        setMessages((prev) => applyDelete(prev, evt.messageId, evt.forEveryone));
        return undefined;
      }
      if (evt.type !== 'message' || !sameId(evt.message.conversation, conversationId)) return;
      const m = evt.message;
      setMessages((prev) => {
        if (prev.some((x) => sameId(x._id, m._id))) return prev;
        const i = m.clientId ? prev.findIndex((x) => x.clientId === m.clientId && x.status) : -1;
        if (i >= 0) {
          const next = prev.slice();
          next[i] = m;
          return next;
        }
        return [m, ...prev];
      });
      if (!sameId(m.sender, userId)) markRead(conversationId);
    });
  }, [conversationId, subscribe, loadLatest, markRead, userId]);

  const loadOlder = async () => {
    if (!hasMore || loadingOlder || !messages.length) return;
    const oldest = messages[messages.length - 1];
    setLoadingOlder(true);
    try {
      // Cursor = the oldest message we have ("<createdAt>_<id>"), so messages
      // sent in the same millisecond are never skipped or repeated.
      const res = await getMessages(conversationId, { before: messageCursor(oldest), limit: PAGE });
      setMessages((prev) => {
        const have = new Set(prev.map((m) => String(m._id)));
        return [
          ...prev,
          ...res.messages
            .slice()
            .reverse()
            .filter((m) => !have.has(String(m._id))),
        ];
      });
      setHasMore(res.hasMore);
    } finally {
      setLoadingOlder(false);
    }
  };

  const deliver = async (pending) => {
    try {
      let extra;
      if (pending.kind === 'image') {
        let photo = uploadedPhotos.current.get(pending.clientId);
        if (!photo) {
          photo = await uploadChatPhoto(pending.asset);
          uploadedPhotos.current.set(pending.clientId, photo);
        }
        extra = { image: photo };
      }
      const sent = await sendMessage(conversationId, pending.text, pending.clientId, extra);
      // Keep showing the phone's copy of a photo we just sent (no reload flash).
      const saved =
        pending.kind === 'image' && sent?.image
          ? { ...sent, image: { ...sent.image, localUri: pending.image?.url } }
          : sent;
      setMessages((prev) => {
        // The socket echo may already have swapped it in.
        if (prev.some((x) => sameId(x._id, saved._id))) {
          return prev.filter((x) => !(x.clientId === pending.clientId && x.status));
        }
        return prev.map((x) => (x.clientId === pending.clientId && x.status ? saved : x));
      });
    } catch {
      setMessages((prev) =>
        prev.map((x) =>
          x.clientId === pending.clientId && x.status ? { ...x, status: 'failed' } : x
        )
      );
    }
  };

  const onSend = () => {
    const body = text.trim();
    if (!body || !conversationId) return;
    const clientId = chat.newClientId();
    const pending = {
      _id: clientId,
      clientId,
      text: body,
      sender: userId,
      createdAt: new Date().toISOString(),
      status: 'sending',
    };
    setMessages((prev) => [pending, ...prev]);
    setText('');
    stopTyping();
    deliver(pending);
  };

  // Photos from the library, up to 5 at once: each is its own message,
  // shown right away from the phone while it uploads in the background.
  const onPickPhotos = async () => {
    if (!conversationId) return;
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Allow photo access', 'TripTape needs access to your photos to send them.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsMultipleSelection: true,
      selectionLimit: MAX_PHOTOS_AT_ONCE,
      quality: 0.8,
    });
    if (result.canceled || !result.assets?.length) return;
    const now = Date.now();
    const pendings = result.assets.slice(0, MAX_PHOTOS_AT_ONCE).map((asset, i) => {
      const clientId = chat.newClientId();
      return {
        _id: clientId,
        clientId,
        kind: 'image',
        text: '',
        image: { url: asset.uri, width: asset.width, height: asset.height },
        asset: {
          uri: asset.uri,
          mimeType: asset.mimeType,
          width: asset.width,
          height: asset.height,
        },
        sender: userId,
        createdAt: new Date(now + i).toISOString(),
        status: 'sending',
      };
    });
    // Newest first in the list: the last picked photo ends up at the bottom.
    setMessages((prev) => [...[...pendings].reverse(), ...prev]);
    // One after another, so they arrive in the order picked.
    for (const p of pendings) await deliver(p); // eslint-disable-line no-await-in-loop
  };

  const retry = (m) => {
    setMessages((prev) =>
      prev.map((x) => (x.clientId === m.clientId ? { ...x, status: 'sending' } : x))
    );
    deliver(m);
  };

  const stopTyping = () => {
    clearTimeout(typingTimer.current);
    if (typingSent.current && conversationId) sendTyping(conversationId, false);
    typingSent.current = false;
  };

  const onChangeText = (value) => {
    setText(value);
    if (!conversationId) return;
    if (!typingSent.current && value) {
      sendTyping(conversationId, true);
      typingSent.current = true;
    }
    clearTimeout(typingTimer.current);
    typingTimer.current = setTimeout(stopTyping, 2500);
  };

  useEffect(() => () => stopTyping(), []); // eslint-disable-line react-hooks/exhaustive-deps

  // Blue ✓✓ on every message of mine sent before the other person last read
  // the chat (1:1 only: a group has no single "read").
  const readUpTo = !isGroup && otherLastReadAt ? new Date(otherLastReadAt).getTime() : 0;

  // Long-press → delete options. Your own message: for everyone or for me;
  // anyone else's: for me. The bubble changes at once; the server confirms.
  const onLongPressMessage = (m) => {
    const mineMsg = sameId(m.sender, userId);
    const run = async (scope) => {
      const before = messages;
      setMessages((prev) => applyDelete(prev, m._id, scope === 'everyone'));
      try {
        await deleteMessage(conversationId, m._id, scope);
      } catch (e) {
        setMessages(before);
        Alert.alert(
          'Not deleted',
          e?.response?.data?.message || 'Check your connection and try again.'
        );
      }
    };
    const canEveryone = mineMsg && !m.deleted;
    Alert.alert(
      'Delete message?',
      undefined,
      [
        ...(canEveryone
          ? [{ text: 'Delete for everyone', style: 'destructive', onPress: () => run('everyone') }]
          : []),
        {
          text: 'Delete for me',
          style: canEveryone ? 'default' : 'destructive',
          onPress: () => run('me'),
        },
        { text: 'Cancel', style: 'cancel' },
      ],
      { cancelable: true }
    );
  };

  // Prefetch shared tapes as they come on screen. Data Saver on: skip it;
  // a tape then only starts downloading when you tap it.
  const { settings } = useSettings();
  const dataSaverRef = useRef(false);
  dataSaverRef.current = Boolean(settings?.toggles?.dataSaver);
  // FlatList wants this function to never change, hence the ref + useRef.
  const onViewableItemsChanged = useRef(({ viewableItems }) => {
    if (dataSaverRef.current) return;
    viewableItems.forEach(({ item }) => {
      if (item?.kind === 'reel' && item.reel) prefetchReel(item.reel);
    });
  }).current;

  const renderItem = ({ item, index }) => (
    <MessageBubble
      message={item}
      older={messages[index + 1]}
      mine={sameId(item.sender, userId)}
      read={Boolean(readUpTo) && !item.status && new Date(item.createdAt).getTime() <= readUpTo}
      onRetry={retry}
      onLongPress={onLongPressMessage}
      // A shared tape: open it in the full-screen viewer (loads it by id).
      onOpenPhoto={setViewerPhoto}
      onOpenListing={(kind, card) =>
        kind === 'trip'
          ? navigation.push('TripDetail', { tripId: card._id, title: card.title })
          : navigation.push('Stay', { stayId: card._id })
      }
      onOpenReel={(card) => {
        // Start the video now (if it isn't already), then open the viewer:
        // it picks up this player, so the video downloads while the viewer
        // fetches the tape's details.
        prefetchReel(card);
        navigation.push('ReelViewer', {
          reelId: card._id,
          thumb: absoluteMediaUrl(card.thumbnailUrl),
        });
      }}
      styles={styles}
      senderName={
        isGroup &&
        !sameId(item.sender, userId) &&
        (showDayBreak(item, messages[index + 1]) ||
          !sameId(messages[index + 1]?.sender, item.sender))
          ? memberNames[String(item.sender)] || 'Member'
          : null
      }
    />
  );

  const title = other?.name || params.title || 'Chat';

  // Group chats: how many are in it. The server's chat list sends the count;
  // otherwise count the names we looked up from the plan.
  let memberCount = live?.members || conversation?.members || 0;
  if (!memberCount) memberCount = Object.keys(memberNames).length;

  // Group chats: tapping the name opens Group info (members, invite, leave).
  const openGroupInfo =
    isGroup && groupPlanId
      ? () =>
          navigation.push('GroupInfo', {
            planId: groupPlanId,
            title,
            memberCount: memberCount || undefined,
          })
      : undefined;

  const isOnline = other?._id && online[String(other._id)];
  // A business on the other side: "TripTape partner · Hostel & stays".
  const agencyLine = !isGroup ? partnerLine(live?.agency || conversation?.agency) : '';
  let subtitle = null;
  if (typing[conversationId]) subtitle = 'typing…';
  else if (isGroup && memberCount) {
    subtitle = `${memberCount} ${memberCount === 1 ? 'member' : 'members'} · tap for group info`;
  } else if (isGroup && openGroupInfo) subtitle = 'Tap for group info';
  else if (isOnline) subtitle = 'online';
  else if (!connected) subtitle = 'connecting…';
  else if (agencyLine) subtitle = agencyLine;

  // Tap the name -> their profile (agency page for agency chats), or
  // Group info for a group chat.
  const agencyRef = live?.agency || conversation?.agency;
  const openProfile = agencyRef?._id
    ? () => navigation.push('AgencyProfile', { agency: agencyRef })
    : other?._id
      ? () => openPerson(other)
      : undefined;
  const onPressTitle = isGroup ? openGroupInfo : openProfile;

  return (
    <View style={styles.container}>
      <Header
        title={title}
        onBack={() => navigation.goBack()}
        onPressTitle={onPressTitle}
        titleA11yLabel={isGroup ? `Open group info for ${title}` : undefined}
        rightElement={other?.isVerified ? <BadgeCheck size={18} color={colors.verified} /> : null}
      />
      {subtitle ? (
        // In a group chat the line under the name opens Group info too.
        <Text
          style={styles.subtitle}
          onPress={isGroup ? openGroupInfo : undefined}
          suppressHighlighting
        >
          {subtitle}
        </Text>
      ) : null}

      {startError ? (
        <View style={styles.center}>
          <Text style={styles.empty}>{startError}</Text>
        </View>
      ) : (
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          // Android is always edge-to-edge on this SDK, so the window no longer
          // resizes for the keyboard; pad on both platforms. No vertical offset: this
          // view's own position already includes the header, so adding one left a
          // header-sized gap above the keyboard.
          behavior="padding"
        >
          {loading || !conversationId ? (
            <View style={styles.center}>
              <ActivityIndicator color={colors.ink} />
            </View>
          ) : !messages.length ? (
            // Outside the inverted list, so it can't render upside down.
            <View style={styles.center}>
              <Text style={styles.empty}>Say hi to {title} 👋</Text>
            </View>
          ) : (
            <FlatList
              // Enough to fill a tall screen of short messages, without building the
              // whole history (default 21 screens) on Android.
              initialNumToRender={15}
              windowSize={11}
              inverted
              data={messages}
              keyExtractor={(m) => String(m._id)}
              renderItem={renderItem}
              // Shared tapes on screen start downloading their first ~2 s,
              // so they play the moment you tap them (like Instagram).
              onViewableItemsChanged={onViewableItemsChanged}
              viewabilityConfig={REEL_VIEWABILITY}
              contentContainerStyle={styles.list}
              onEndReached={loadOlder}
              onEndReachedThreshold={0.3}
              keyboardShouldPersistTaps="handled"
              ListFooterComponent={
                loadingOlder ? (
                  <ActivityIndicator style={{ margin: SPACING.md }} color={colors.ink} />
                ) : null
              }
            />
          )}

          <View
            style={[
              styles.composer,
              // Breathing room above the home indicator / screen edge; tighter with the keyboard up.
              {
                paddingBottom: keyboardOpen
                  ? SPACING.sm
                  : Math.max(insets.bottom + SPACING.sm, SPACING.lg),
              },
            ]}
          >
            <TouchableOpacity
              onPress={onPickPhotos}
              disabled={!conversationId}
              style={[styles.photoBtn, !conversationId && { opacity: 0.4 }]}
              accessibilityRole="button"
              accessibilityLabel="Send photos"
              hitSlop={6}
            >
              <ImagePlus size={22} color={colors.ink} />
            </TouchableOpacity>
            <TextInput
              {...WRITING_INPUT} // keyboard autocorrect (Gboard too)
              style={styles.input}
              value={text}
              onChangeText={onChangeText}
              placeholder="Message…"
              placeholderTextColor={colors.textMuted}
              multiline
              maxLength={4000}
            />
            <TouchableOpacity
              onPress={onSend}
              disabled={!text.trim() || !conversationId}
              style={[styles.sendBtn, (!text.trim() || !conversationId) && { opacity: 0.4 }]}
              accessibilityLabel="Send message"
            >
              <SendHorizontal size={18} color={colors.ink} />
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      )}
      <PostPhotoViewer
        photos={viewerPhoto ? [viewerPhoto] : []}
        index={0}
        visible={Boolean(viewerPhoto)}
        onClose={() => setViewerPhoto(null)}
      />
    </View>
  );
}
