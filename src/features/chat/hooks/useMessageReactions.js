import { useCallback, useEffect, useRef } from 'react';
import { reactToMessage } from '../../../api/chat';
import { myReaction, withMyReaction } from '../utils/reactions';
import { tapLight } from '../../../utils/haptics';

const sameId = (a, b) => String(a) === String(b);

/**
 * Reactions in an open chat: mine change at once (and roll back if the
 * server says no); everyone else's arrive live over the socket.
 *
 *   react(message, emoji) → set it, or take it off if it's already mine
 *   love(message)         → ❤️ (a double-tap; never takes it off)
 */
export function useMessageReactions({ conversationId, userId, messages, setMessages, subscribe }) {
  // The latest list, so a reaction always starts from what's on screen now.
  const listRef = useRef(messages);
  listRef.current = messages;

  const patch = useCallback(
    (messageId, reactions) =>
      setMessages((prev) => prev.map((m) => (sameId(m._id, messageId) ? { ...m, reactions } : m))),
    [setMessages]
  );

  useEffect(() => {
    if (!conversationId) return undefined;
    return subscribe((evt) => {
      if (evt.type === 'reaction' && sameId(evt.conversationId, conversationId)) {
        patch(evt.messageId, evt.reactions);
      }
    });
  }, [conversationId, subscribe, patch]);

  const react = useCallback(
    async (message, emoji) => {
      if (!conversationId || message.status || message.deleted) return;
      const now = listRef.current.find((m) => sameId(m._id, message._id)) || message;
      const before = now.reactions;
      const next = myReaction(before, userId) === emoji ? null : emoji;
      if (next) tapLight();
      patch(now._id, withMyReaction(before, userId, next));
      try {
        const res = await reactToMessage(conversationId, now._id, next);
        patch(now._id, res.reactions);
      } catch {
        patch(now._id, before);
      }
    },
    [conversationId, userId, patch]
  );

  const love = useCallback(
    (message) => {
      const now = listRef.current.find((m) => sameId(m._id, message._id)) || message;
      if (myReaction(now.reactions, userId) !== '❤️') react(now, '❤️');
      else tapLight();
    },
    [react, userId]
  );

  return { react, love };
}
