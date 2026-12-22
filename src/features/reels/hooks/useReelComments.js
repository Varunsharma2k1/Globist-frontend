import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import {
  getReelComments,
  getCommentReplies,
  postReelComment,
  deleteReelComment,
  likeComment,
  unlikeComment,
  commentCursor,
} from '../../../api/reels';
import { useReelEngagement } from '../context/ReelEngagementContext';
import { createLikeSync } from '../likeSync';
import { sendWithRetry } from '../retry';

const isServerId = (id) => /^[a-f0-9]{24}$/.test(String(id || ''));
const PAGE = 30; // the server's default page of top-level comments

/** A new id for each comment, made on the phone: lets the server spot retries. */
const newClientId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

/**
 * Server comment → the row the sheet renders.
 * `key` stays the same from "Posting…" to saved, so the row never flickers.
 */
function toRow(c, { meId, reelOwnerId, key }) {
  const isOwn = Boolean(meId && String(c.user?._id) === meId);
  return {
    key: key || c.clientId || c._id,
    id: c._id, // null while still posting
    clientId: c.clientId,
    parentId: c.parent ? String(c.parent) : null,
    author: c.user?.username ? `@${c.user.username}` : c.user?.name || 'Traveller',
    user: c.user?._id ? c.user : null, // tap the author → their profile
    text: c.text,
    createdAt: new Date(c.createdAt).getTime(),
    serverCreatedAt: c.createdAt, // for page cursors
    isOwn,
    canDelete: isOwn || Boolean(meId && reelOwnerId === meId), // own comment, or any on my tape
    likes: c.likes || 0,
    liked: Boolean(c.likedByMe),
    replyCount: c.replyCount || 0,
    replies: [],
    repliesShown: false,
    repliesLoading: false,
    status: 'sent', // 'sending' | 'sent' | 'failed'
  };
}

/** Apply `fn` to the row with this key, whether it's a comment or a reply. */
function updateRow(rows, key, fn) {
  return rows.map((row) => {
    if (row.key === key) return fn(row);
    if (!row.replies.length) return row;
    const replies = row.replies.map((r) => (r.key === key ? fn(r) : r));
    return replies.some((r, i) => r !== row.replies[i]) ? { ...row, replies } : row;
  });
}

const findById = (rows, id) => {
  for (const row of rows) {
    if (row.id === id) return row;
    const reply = row.replies.find((r) => r.id === id);
    if (reply) return reply;
  }
  return null;
};

/**
 * A tape's comments, Instagram-style and availability first:
 *
 *  - Posting shows the comment AT ONCE ("Posting…") and sends it in the
 *    background, retrying through bad signal. The same clientId is sent
 *    every time, so a retry can't make a duplicate. If it really fails,
 *    the row says "Couldn't post · Tap to retry": the text is never lost.
 *  - Replies are one level deep (like Instagram): "View 3 replies".
 *  - Likes on comments use the same sender as tape likes (likeSync): instant,
 *    fast taps merged, retried, only undone if the server refuses.
 *  - Older comments load as you scroll (cursor pages, never skip or repeat).
 *  - Delete: your own comments, or any on your tape. Removed at once, put
 *    back if the server refuses.
 */
export function useReelComments(reel, open) {
  const engagement = useReelEngagement();
  const navigation = useNavigation();
  const meId = engagement?.meId;
  const reelId = reel._id;
  const reelOwnerId = String(reel.user?._id || reel.user || '');
  const real = isServerId(reelId);

  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [replyTo, setReplyTo] = useState(null); // { parentKey, parentId, author }

  // Don't update state after the reel scrolls away (requests may still finish).
  const alive = useRef(true);
  // Set on every mount, not only the first: React remounts on live reload
  // (and in StrictMode), and a flag left at false would ignore every update.
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);
  const set = useCallback((fn) => alive.current && setComments(fn), []);
  const rowOpts = useMemo(() => ({ meId, reelOwnerId }), [meId, reelOwnerId]);

  // ── Loading ─────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!open || !real) return undefined;
    let current = true;
    setLoading(true);
    getReelComments(reelId)
      .then((list) => {
        if (!current) return;
        const fresh = list.map((c) => toRow(c, rowOpts));
        // Keep comments still posting / failed on top: they're not on the server yet.
        set((prev) => {
          const local = prev.filter((r) => r.status !== 'sent');
          const localIds = new Set(local.map((r) => r.id).filter(Boolean));
          return [...local, ...fresh.filter((r) => !localIds.has(r.id))];
        });
        setHasMore(list.length >= PAGE);
      })
      .catch(() => {}) // offline: the sheet still opens, with whatever we had
      .finally(() => current && setLoading(false));
    return () => {
      current = false;
    };
  }, [open, real, reelId, rowOpts, set]);

  /** Older comments, when the list is scrolled near its end. */
  const loadMore = useCallback(async () => {
    if (!hasMore || loadingMore || loading) return;
    const lastSent = [...comments].reverse().find((r) => r.status === 'sent');
    if (!lastSent) return;
    setLoadingMore(true);
    try {
      const list = await getReelComments(
        reelId,
        commentCursor({ createdAt: lastSent.serverCreatedAt, _id: lastSent.id })
      );
      set((prev) => {
        const have = new Set(prev.map((r) => r.id));
        return [...prev, ...list.filter((c) => !have.has(c._id)).map((c) => toRow(c, rowOpts))];
      });
      setHasMore(list.length >= PAGE);
    } catch {
      // Offline: try again on the next scroll.
    } finally {
      if (alive.current) setLoadingMore(false);
    }
  }, [hasMore, loadingMore, loading, comments, reelId, rowOpts, set]);

  /** "View N replies": load the next replies of a thread (oldest first). */
  const showReplies = useCallback(
    async (row) => {
      set((prev) =>
        updateRow(prev, row.key, (r) => ({ ...r, repliesShown: true, repliesLoading: true }))
      );
      const lastSent = [...row.replies].reverse().find((r) => r.status === 'sent');
      try {
        const list = await getCommentReplies(
          row.id,
          lastSent ? commentCursor({ createdAt: lastSent.serverCreatedAt, _id: lastSent.id }) : ''
        );
        set((prev) =>
          updateRow(prev, row.key, (r) => {
            const have = new Set(r.replies.map((x) => x.id));
            const added = list.filter((c) => !have.has(c._id)).map((c) => toRow(c, rowOpts));
            return { ...r, replies: [...r.replies, ...added], repliesLoading: false };
          })
        );
      } catch {
        set((prev) => updateRow(prev, row.key, (r) => ({ ...r, repliesLoading: false })));
      }
    },
    [rowOpts, set]
  );

  const hideReplies = useCallback(
    (row) => set((prev) => updateRow(prev, row.key, (r) => ({ ...r, repliesShown: false }))),
    [set]
  );

  // ── Posting (optimistic, retried, idempotent) ───────────────────────────
  /** Sends one comment row until the server has it (or refuses it). */
  const deliver = useCallback(
    async (row) => {
      try {
        const saved = await sendWithRetry(() =>
          postReelComment(reelId, {
            text: row.text,
            parentId: row.parentId,
            clientId: row.clientId,
          })
        );
        const savedRow = toRow(saved, { ...rowOpts, key: row.key });
        set((prev) => {
          let next = updateRow(prev, row.key, () => ({ ...savedRow, replies: [] }));
          // A reply: its thread now has one more on the server.
          if (row.parentId) {
            next = next.map((r) =>
              r.id === row.parentId ? { ...r, replyCount: r.replyCount + 1 } : r
            );
          }
          return next;
        });
      } catch (err) {
        engagement?.bumpComments(reelId, -1); // it didn't make it: take it back off the count
        const message = err?.response?.data?.message || "Couldn't post";
        if (__DEV__) {
          console.warn('[comments] post failed', err?.response?.status ?? 'NETWORK', message);
        }
        set((prev) =>
          updateRow(prev, row.key, (r) => ({ ...r, status: 'failed', error: message }))
        );
      }
    },
    [engagement, reelId, rowOpts, set]
  );

  const handlePostComment = useCallback(() => {
    const text = commentText.trim();
    if (!text) return false;
    if (!real) {
      // A tape that never reached the server: nowhere to save the comment.
      // Say so, instead of a Send button that silently does nothing.
      Alert.alert('Not posted yet', 'Comments open once this tape has finished posting.');
      return false;
    }
    if (!meId) {
      navigation.navigate('Auth');
      return false;
    }
    const clientId = newClientId();
    const row = {
      ...toRow(
        {
          _id: null,
          clientId,
          parent: replyTo?.parentId || null,
          user: { _id: meId, name: 'You' },
          text,
          createdAt: new Date().toISOString(),
        },
        rowOpts
      ),
      author: 'You',
      status: 'sending',
    };
    // Show it now: on top, or at the end of its thread.
    set((prev) =>
      replyTo
        ? updateRow(prev, replyTo.parentKey, (p) => ({
            ...p,
            repliesShown: true,
            replies: [...p.replies, row],
          }))
        : [row, ...prev]
    );
    engagement?.bumpComments(reelId, 1);
    setCommentText('');
    setReplyTo(null);
    deliver(row);
    return !replyTo; // true → the sheet scrolls to the top to show it
  }, [commentText, real, meId, navigation, replyTo, rowOpts, set, engagement, reelId, deliver]);

  /** "Couldn't post · Tap to retry": same clientId, so it can't double-post. */
  const retryComment = useCallback(
    (row) => {
      set((prev) => updateRow(prev, row.key, (r) => ({ ...r, status: 'sending', error: null })));
      engagement?.bumpComments(reelId, 1);
      deliver(row);
    },
    [set, engagement, reelId, deliver]
  );

  // ── Replying ────────────────────────────────────────────────────────────
  /** Tap "Reply": the composer replies in this thread, starting with @name. */
  const startReply = useCallback(
    (row) => {
      if (!row.id) return; // can't reply to a comment that isn't saved yet
      const parent = row.parentId ? comments.find((r) => r.id === row.parentId) : row;
      if (!parent) return;
      setReplyTo({ parentKey: parent.key, parentId: parent.id, author: row.author });
      if (row.author.startsWith('@')) setCommentText(`${row.author} `);
    },
    [comments]
  );
  const cancelReply = useCallback(() => {
    setReplyTo(null);
    setCommentText('');
  }, []);

  // ── Liking comments (same sender as tape likes) ─────────────────────────
  const syncRef = useRef(null);
  if (!syncRef.current) {
    const setLike = (id, fields) =>
      set((prev) => {
        const row = findById(prev, id);
        return row ? updateRow(prev, row.key, (r) => ({ ...r, ...fields })) : prev;
      });
    syncRef.current = createLikeSync({
      send: (id, on) => (on ? likeComment(id) : unlikeComment(id)),
      onSaved: (id, likes) => setLike(id, { likes }),
      onRevert: (id, liked, likes) => setLike(id, { liked, likes }),
    });
  }
  useEffect(() => () => syncRef.current.clear(), []);

  const toggleCommentLike = useCallback(
    (row) => {
      if (!row.id) return; // not saved yet
      if (!meId) {
        navigation.navigate('Auth');
        return;
      }
      const on = !row.liked;
      set((prev) =>
        updateRow(prev, row.key, (r) => ({
          ...r,
          liked: on,
          likes: Math.max(0, r.likes + (on ? 1 : -1)),
        }))
      );
      syncRef.current.set(row.id, on, { liked: row.liked, count: row.likes });
    },
    [meId, navigation, set]
  );

  // ── Deleting ────────────────────────────────────────────────────────────
  const removeNow = useCallback(
    async (row) => {
      // A comment that never reached the server just disappears.
      if (!row.id) {
        set((prev) =>
          prev
            .filter((r) => r.key !== row.key)
            .map((r) => ({ ...r, replies: r.replies.filter((x) => x.key !== row.key) }))
        );
        return;
      }
      const before = comments; // to put it back if the server refuses
      const gone = row.parentId ? 1 : 1 + row.replyCount;
      set((prev) =>
        prev
          .filter((r) => r.key !== row.key)
          .map((r) =>
            r.id === row.parentId
              ? {
                  ...r,
                  replyCount: Math.max(0, r.replyCount - 1),
                  replies: r.replies.filter((x) => x.key !== row.key),
                }
              : r
          )
      );
      engagement?.bumpComments(reelId, -gone);
      try {
        await sendWithRetry(() => deleteReelComment(row.id));
      } catch (err) {
        if (err?.response?.status === 404) return; // already gone: that's what we wanted
        set(() => before);
        engagement?.bumpComments(reelId, gone);
        Alert.alert("Couldn't delete", err?.response?.data?.message || 'Try again.');
      }
    },
    [comments, engagement, reelId, set]
  );

  const deleteComment = useCallback(
    (row) => {
      if (row.status === 'sending') return undefined; // wait until it's saved (or fails)
      if (!row.id) return removeNow(row);
      const extra = !row.parentId && row.replyCount ? ' Its replies will be deleted too.' : '';
      Alert.alert('Delete comment?', `This can't be undone.${extra}`, [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: () => removeNow(row) },
      ]);
      return undefined;
    },
    [removeNow]
  );

  const commentCount = (reel.comments || 0) + ((real && engagement?.commentDelta[reelId]) || 0);

  return {
    comments,
    commentCount,
    loading,
    loadingMore,
    hasMore,
    loadMore,
    commentText,
    setCommentText,
    replyTo,
    startReply,
    cancelReply,
    handlePostComment,
    retryComment,
    toggleCommentLike,
    deleteComment,
    showReplies,
    hideReplies,
  };
}

export default useReelComments;
