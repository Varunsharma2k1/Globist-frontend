import { useCallback, useEffect, useState } from 'react';
import { Alert } from 'react-native';
import { editMessage } from '../../../api/chat';

const EDIT_WINDOW_MS = 15 * 60 * 1000; // same as the server
const sameId = (a, b) => String(a) === String(b);

/** Can I still edit this message? My own saved text, under 15 minutes old. */
export const canEditMessage = (m, mine) =>
  Boolean(
    m &&
    mine &&
    !m.deleted &&
    !m.status &&
    (m.kind || 'text') === 'text' &&
    Date.now() - new Date(m.createdAt).getTime() < EDIT_WINDOW_MS
  );

/**
 * Editing my messages: the composer fills with the words, "Editing message"
 * shows above it, and saving changes the bubble at once (put back if the
 * server says no). Edits by others arrive live; quotes of an edited message
 * follow it.
 */
export function useMessageEdit({ conversationId, setMessages, subscribe, setText, inputRef }) {
  const [editing, setEditing] = useState(null);

  const apply = useCallback(
    (messageId, text, editedAt) =>
      setMessages((prev) =>
        prev.map((m) => {
          if (sameId(m._id, messageId)) return { ...m, text, editedAt };
          if (m.reply && sameId(m.reply.message, messageId)) {
            return { ...m, reply: { ...m.reply, text: text.slice(0, 140) } };
          }
          return m;
        })
      ),
    [setMessages]
  );

  useEffect(() => {
    if (!conversationId) return undefined;
    return subscribe((evt) => {
      if (evt.type === 'edited' && sameId(evt.conversationId, conversationId)) {
        apply(evt.messageId, evt.text, evt.editedAt);
      }
    });
  }, [conversationId, subscribe, apply]);

  const start = useCallback(
    (m) => {
      setEditing(m);
      setText(m.text || '');
      setTimeout(() => inputRef.current?.focus(), 60);
    },
    [setText, inputRef]
  );

  const cancel = useCallback(() => {
    setEditing(null);
    setText('');
  }, [setText]);

  const save = useCallback(
    async (body) => {
      const m = editing;
      if (!m) return;
      setEditing(null);
      setText('');
      if (!body || body === m.text) return;
      apply(m._id, body, new Date().toISOString());
      try {
        const res = await editMessage(conversationId, m._id, body);
        apply(m._id, res.text, res.editedAt);
      } catch (e) {
        apply(m._id, m.text, m.editedAt);
        Alert.alert(
          'Not edited',
          e?.response?.data?.message || 'Check your connection and try again.'
        );
      }
    },
    [editing, conversationId, apply, setText]
  );

  return { editing, start, cancel, save };
}
