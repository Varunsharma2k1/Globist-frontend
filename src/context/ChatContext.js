import React, { createContext, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';
import * as tokenStore from '../api/tokenStore';
import { useAuth } from '../hooks/useAuth';
import { getConversationsPage, postMessage, markConversationRead } from '../api/chat';
import { appendPage, refreshFirstPage, timeOf } from '../utils/pagedList';
import { createChatSocket, emitWithAck } from '../features/chat/socket';
import * as messageCache from '../features/chat/messageCache';
import { loadUserCaches, peekUserCache, writeUserCache, clearUserCaches } from '../utils/userCache';

/**
 * Chat session for the signed-in user: one Socket.IO connection, the inbox
 * list (kept live from `message:new`), unread totals, typing and presence.
 * Thread screens subscribe to per-conversation events via `subscribe`.
 *
 * Sending goes over the socket when connected and falls back to REST
 * otherwise; a client-generated id makes both paths idempotent.
 */
export const ChatContext = createContext(null);

// A chat's last activity, for sorting the inbox (newest first).
const activityOf = (c) => timeOf(c.lastMessage?.createdAt || c.updatedAt);
// Chats kept in the saved copy (utils/userCache): the first page is enough
// for an instant inbox; older ones load as you scroll, as usual.
const SAVED_CHATS = 30;

const newClientId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

export function ChatProvider({ children }) {
  const { user, loading: authLoading } = useAuth();
  const signedIn = Boolean(user && !user.isGuest && user._id);
  const userId = signedIn ? String(user._id) : null;

  // Saved copies on the phone, so the inbox and chats open instantly:
  // messages (messageCache.js) and the inbox lists (utils/userCache.js:
  // chat list, notifications, communities). Loaded from disk at sign-in,
  // deleted at sign-out. Not while auth is still starting up, or every cold
  // start would look like a sign-out.
  const cacheReady = useRef(Promise.resolve());
  useEffect(() => {
    if (userId) {
      cacheReady.current = Promise.all([
        messageCache.hydrate(userId),
        loadUserCaches(userId).then(() => {
          const saved = peekUserCache('conversations', userId);
          // Only if the server's list hasn't already arrived.
          if (saved) setConversations((prev) => (prev.length ? prev : saved));
        }),
      ]);
    } else if (!authLoading) {
      messageCache.clear();
      clearUserCaches();
    }
  }, [userId, authLoading]);

  const socketRef = useRef(null);
  const listenersRef = useRef(new Set());
  const [connected, setConnected] = useState(false);
  // The chat list. Starts from the saved copy (if it's in memory already),
  // then the server's list replaces it.
  const [conversations, setConversations] = useState(
    () => (userId && peekUserCache('conversations', userId)) || []
  );
  const fromServer = useRef(false); // got the list from the server at least once
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [typing, setTyping] = useState({}); // conversationId -> bool
  const [online, setOnline] = useState({}); // userId -> bool
  const typingTimers = useRef({});

  const emit = useCallback((event) => {
    listenersRef.current.forEach((fn) => fn(event));
  }, []);

  // Group plans whose screens are open: (re)joined on every connect.
  const plansRef = useRef(new Set());
  const watchPlan = useCallback((planId) => {
    const id = String(planId);
    plansRef.current.add(id);
    const s = socketRef.current;
    if (s?.connected) s.emit('plan:subscribe', { planId: id }, () => {});
    return () => {
      plansRef.current.delete(id);
      socketRef.current?.emit('plan:unsubscribe', { planId: id }, () => {});
    };
  }, []);

  const subscribe = useCallback((fn) => {
    listenersRef.current.add(fn);
    return () => listenersRef.current.delete(fn);
  }, []);

  const upsertConversation = useCallback((conv) => {
    setConversations((prev) => {
      const rest = prev.filter((c) => String(c._id) !== String(conv._id));
      return [conv, ...rest].sort((a, b) => activityOf(b) - activityOf(a));
    });
  }, []);

  // ── Paging the chat list (cursor pages of 30, see utils/pagedList) ──
  // nextCursor: where the next page starts (null = no more chats).
  // pagesLoaded > 1: you've scrolled into older chats; a refresh then keeps them.
  const paging = useRef({ nextCursor: null, pagesLoaded: 0, loading: false });
  const [hasMoreConversations, setHasMoreConversations] = useState(false);
  const [loadingMoreConversations, setLoadingMoreConversations] = useState(false);

  const refresh = useCallback(async () => {
    if (!signedIn) return;
    setLoading(true);
    try {
      const { conversations: list, nextCursor } = await getConversationsPage();
      const p = paging.current;
      const loadedMore = p.pagesLoaded > 1;
      fromServer.current = true;
      setConversations((prev) =>
        refreshFirstPage(prev, list, { loadedMore, sortValue: activityOf })
      );
      // Older pages already loaded: their cursor still says where to go next.
      if (!loadedMore) {
        p.nextCursor = nextCursor;
        p.pagesLoaded = 1;
        setHasMoreConversations(Boolean(nextCursor));
      }
      setError(null);
      // Download recent chats' messages in the background, so they open
      // instantly. (After the saved copy is loaded, so nothing up to date
      // is downloaded again.)
      cacheReady.current.then(() => messageCache.prefetchRecent(list)).catch(() => {});
    } catch (e) {
      setError('Could not load chats');
    } finally {
      setLoading(false);
    }
  }, [signedIn]);

  // Connect / disconnect with the session.
  useEffect(() => {
    if (!signedIn) {
      setConversations([]);
      return undefined;
    }
    let cancelled = false;
    let socket;
    // The chat list is loaded when the socket connects (see 'connect'
    // below). Loading it before that as well meant downloading it twice
    // at every app start. If the socket is slow or can't connect at all,
    // this timer loads it over plain REST so the inbox isn't left empty.
    if (!fromServer.current) setLoading(true);
    const fallbackTimer = setTimeout(() => {
      if (!cancelled && !socket?.connected) refresh();
    }, 3000);

    (async () => {
      const token = await tokenStore.getAccessToken();
      if (cancelled) return;
      if (!token) {
        clearTimeout(fallbackTimer); // not signed in properly: nothing to load
        setLoading(false);
        return;
      }
      socket = createChatSocket(tokenStore.getAccessToken);
      socketRef.current = socket;

      socket.on('connect', () => {
        setConnected(true);
        clearTimeout(fallbackTimer);
        // First connect: load the list. Reconnect: catch up on anything
        // missed while disconnected. (Done after the socket is live, so no
        // message can slip in between the download and the live updates.)
        refresh();
        plansRef.current.forEach((id) => socket.emit('plan:subscribe', { planId: id }, () => {}));
        emit({ type: 'reconnect' });
      });
      socket.on('disconnect', () => setConnected(false));
      socket.on('connect_error', () => {
        setConnected(false);
        // Auth rejections aren't retried by socket.io itself; retry with a fresh token.
        if (!socket.active) setTimeout(() => !cancelled && socket.connect(), 5000);
      });

      socket.on('message:new', ({ message, conversation }) => {
        upsertConversation(conversation);
        messageCache.addMessage(message); // keep the saved copy current
        emit({ type: 'message', message, conversation });
        if (String(message.sender) !== userId) {
          setTyping((t) => ({ ...t, [conversation._id]: false }));
        }
      });
      // Deleted for everyone (any phone in the chat) or for me (my other devices).
      socket.on('message:deleted', (evt) => {
        if (evt.lastMessageText) {
          setConversations((prev) =>
            prev.map((c) =>
              String(c._id) === evt.conversationId && c.lastMessage
                ? { ...c, lastMessage: { ...c.lastMessage, text: evt.lastMessageText } }
                : c
            )
          );
        }
        emit({ type: 'deleted', ...evt });
      });
      // Someone reacted to a message (or took their reaction off).
      socket.on('message:reaction', (evt) => emit({ type: 'reaction', ...evt }));
      // A message's words were changed by its sender.
      socket.on('message:edited', (evt) => {
        if (evt.lastMessageText) {
          setConversations((prev) =>
            prev.map((c) =>
              String(c._id) === evt.conversationId && c.lastMessage
                ? { ...c, lastMessage: { ...c.lastMessage, text: evt.lastMessageText } }
                : c
            )
          );
        }
        emit({ type: 'edited', ...evt });
      });
      socket.on('conversation:read', (evt) => {
        if (evt.userId === userId) {
          setConversations((prev) =>
            prev.map((c) => (String(c._id) === evt.conversationId ? { ...c, unread: 0 } : c))
          );
        } else {
          setConversations((prev) =>
            prev.map((c) =>
              String(c._id) === evt.conversationId
                ? {
                    ...c,
                    otherLastReadAt: evt.at,
                    // Group chats: each member's own read time ("Seen by").
                    readAt: { ...(c.readAt || {}), [evt.userId]: evt.at },
                  }
                : c
            )
          );
        }
        emit({ type: 'read', ...evt });
      });
      socket.on('typing', ({ conversationId, name, isTyping }) => {
        clearTimeout(typingTimers.current[conversationId]);
        // Truthy while typing: the typer's first name when the server sends it.
        setTyping((t) => ({ ...t, [conversationId]: isTyping ? name || true : false }));
        // Auto-clear in case the "stopped typing" event is lost.
        if (isTyping) {
          typingTimers.current[conversationId] = setTimeout(
            () => setTyping((t) => ({ ...t, [conversationId]: false })),
            5000
          );
        }
      });
      socket.on('plan:updated', (evt) => emit({ type: 'plan', ...evt }));
      // My plans inbox hint (sent to every member, no room needed).
      socket.on('plan:update', (evt) => emit({ type: 'planInbox', ...evt }));
      socket.on('presence', ({ userId: id, online: isOnline }) =>
        setOnline((o) => ({ ...o, [id]: isOnline }))
      );
    })();

    return () => {
      cancelled = true;
      clearTimeout(fallbackTimer);
      if (socket) {
        socket.removeAllListeners();
        socket.disconnect();
      }
      socketRef.current = null;
      setConnected(false);
    };
  }, [signedIn, userId, refresh, emit, upsertConversation]);

  /** Load the next page of older chats (call when the list nears its end). */
  const loadMoreConversations = useCallback(async () => {
    const p = paging.current;
    if (!signedIn || p.loading || !p.nextCursor) return;
    p.loading = true;
    setLoadingMoreConversations(true);
    try {
      const { conversations: more, nextCursor } = await getConversationsPage({
        cursor: p.nextCursor,
      });
      setConversations((prev) => appendPage(prev, more));
      p.nextCursor = nextCursor;
      p.pagesLoaded += 1;
      setHasMoreConversations(Boolean(nextCursor));
    } catch {
      // Offline: try again on the next scroll.
    } finally {
      p.loading = false;
      setLoadingMoreConversations(false);
    }
  }, [signedIn]);

  // Save the chat list whenever it changes (new message, read…), so the
  // inbox shows it instantly next time. Only once the server's list is in,
  // so the empty list before it never overwrites the saved one.
  useEffect(() => {
    if (userId && fromServer.current) {
      writeUserCache('conversations', userId, conversations.slice(0, SAVED_CHATS));
    }
  }, [userId, conversations]);
  useEffect(() => {
    if (!userId) {
      fromServer.current = false;
      paging.current = { nextCursor: null, pagesLoaded: 0, loading: false };
      setHasMoreConversations(false);
    }
  }, [userId]);

  // Reconnect promptly when the app returns to the foreground.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      const s = socketRef.current;
      if (state === 'active' && s && !s.connected) s.connect();
    });
    return () => sub.remove();
  }, []);

  // `extra`: { image: { key, width, height } } for a photo (text = its caption).
  const sendMessage = useCallback(
    async (conversationId, text, clientId = newClientId(), extra = {}) => {
      const socket = socketRef.current;
      let message;
      try {
        ({ message } = await emitWithAck(socket, 'message:send', {
          conversationId,
          text,
          clientId,
          ...extra,
        }));
      } catch (e) {
        if (e.message !== 'offline' && e.message !== 'timeout') throw e;
        // Socket unavailable: same clientId over REST, so no duplicate if the
        // socket attempt actually landed.
        message = await postMessage(conversationId, { text, clientId, ...extra });
      }
      return message;
    },
    []
  );

  const markRead = useCallback(async (conversationId) => {
    setConversations((prev) =>
      prev.map((c) => (String(c._id) === String(conversationId) ? { ...c, unread: 0 } : c))
    );
    try {
      await emitWithAck(socketRef.current, 'conversation:read', { conversationId });
    } catch {
      markConversationRead(conversationId).catch(() => {});
    }
  }, []);

  const sendTyping = useCallback((conversationId, isTyping) => {
    const s = socketRef.current;
    if (s?.connected) s.emit('typing', { conversationId, isTyping });
  }, []);

  const queryPresence = useCallback(async (ids) => {
    try {
      const res = await emitWithAck(socketRef.current, 'presence:query', { userIds: ids });
      setOnline((o) => {
        const next = { ...o };
        ids.forEach((id) => (next[id] = res.online.includes(id)));
        return next;
      });
    } catch {
      /* offline: leave presence unknown */
    }
  }, []);

  const unreadTotal = useMemo(
    () => conversations.reduce((sum, c) => sum + (c.unread || 0), 0),
    [conversations]
  );

  const value = useMemo(
    () => ({
      userId,
      connected,
      conversations,
      loading,
      error,
      unreadTotal,
      typing,
      online,
      refresh,
      hasMoreConversations,
      loadingMoreConversations,
      loadMoreConversations,
      subscribe,
      watchPlan,
      sendMessage,
      markRead,
      sendTyping,
      queryPresence,
      upsertConversation,
      newClientId,
    }),
    [
      userId,
      connected,
      conversations,
      loading,
      error,
      unreadTotal,
      typing,
      online,
      refresh,
      hasMoreConversations,
      loadingMoreConversations,
      loadMoreConversations,
      subscribe,
      watchPlan,
      sendMessage,
      markRead,
      sendTyping,
      queryPresence,
      upsertConversation,
    ]
  );

  return <ChatContext.Provider value={value}>{children}</ChatContext.Provider>;
}
