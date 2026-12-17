import { useCallback, useEffect, useRef, useState } from 'react';
import {
  getQuestionComments,
  postQuestionComment,
  deleteQuestionComment,
} from '../../../api/questionDiscussion';

const newClientId = () => `q${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;

/**
 * One question's discussion: pages newest first, an optional pick filter,
 * optimistic posting (shows at once, retry-safe via clientId) and deleting
 * your own comments.
 */
export function useQuestionDiscussion(questionId, me) {
  const [pick, setPick] = useState(null); // null = everyone
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [cursor, setCursor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [sending, setSending] = useState(false);
  const busy = useRef(false);
  const req = useRef(0); // ignore answers for an older filter

  const load = useCallback(
    async (before) => {
      if (busy.current && before) return;
      busy.current = true;
      const id = ++req.current;
      try {
        const page = await getQuestionComments(questionId, { before, pick });
        if (id !== req.current) return;
        setItems((cur) => (before ? [...cur, ...page.items] : page.items));
        setCursor(page.nextCursor);
        if (!before && page.total != null && !pick) setTotal(page.total);
        setError(null);
      } catch (e) {
        if (id === req.current) setError(e);
      } finally {
        busy.current = false;
        if (id === req.current) setLoading(false);
      }
    },
    [questionId, pick]
  );

  useEffect(() => {
    setLoading(true);
    load(null);
  }, [load]);

  const loadMore = useCallback(() => cursor && load(cursor), [cursor, load]);

  /** Returns true once saved. */
  const post = useCallback(
    async (text, mentions = []) => {
      const clean = text.trim();
      if (!clean || sending) return false;
      const clientId = newClientId();
      const temp = {
        id: clientId,
        text: clean,
        createdAt: new Date().toISOString(),
        user: me
          ? {
              _id: me._id,
              name: (me.name || '').split(' ')[0],
              handle: me.username || (me.name || '').split(' ')[0],
              avatar: me.avatar,
            }
          : null,
        pick: null,
        mentions: [],
        mine: true,
        status: 'sending',
      };
      setSending(true);
      setItems((cur) => [temp, ...cur]);
      try {
        const saved = await postQuestionComment(questionId, clean, clientId, mentions);
        setItems((cur) => cur.map((c) => (c.id === clientId ? saved : c)));
        setTotal((n) => n + 1);
        return true;
      } catch {
        setItems((cur) => cur.filter((c) => c.id !== clientId));
        return false;
      } finally {
        setSending(false);
      }
    },
    [questionId, me, sending]
  );

  const remove = useCallback(async (comment) => {
    setItems((cur) => cur.filter((c) => c.id !== comment.id));
    setTotal((n) => Math.max(0, n - 1));
    try {
      await deleteQuestionComment(comment.id);
    } catch {
      setItems((cur) => [comment, ...cur].sort((a, b) => (a.id < b.id ? 1 : -1)));
      setTotal((n) => n + 1);
    }
  }, []);

  return {
    items,
    total,
    pick,
    setPick,
    loading,
    error,
    sending,
    hasMore: Boolean(cursor),
    loadMore,
    retry: () => load(null),
    post,
    remove,
  };
}
