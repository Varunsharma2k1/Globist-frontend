import { useCallback, useEffect, useRef, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { getPlansInbox, votePlanPoll } from '../../../api/plans';
import { useChat } from '../../../hooks/useChat';

/**
 * The My plans inbox, live while the screen is focused: any `plan:update`
 * hint (message, vote, member, stage) or a socket reconnect refetches the
 * first page (debounced). Typing comes from the chat session, keyed by the
 * plan's conversation id. Voting in the live banner is optimistic; its
 * result stays on screen until you leave, even though the server stops
 * listing a vote you've already cast.
 */
export function useMyPlans() {
  const { subscribe, typing, connected } = useChat();
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [voted, setVoted] = useState(null); // the live poll after my vote
  const timer = useRef(null);
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      clearTimeout(timer.current);
    };
  }, []);

  const load = useCallback(async () => {
    try {
      const next = await getPlansInbox();
      if (!alive.current) return;
      setData(next);
      setError(null);
    } catch (e) {
      if (alive.current) setError(e);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
      const unsub = subscribe((evt) => {
        if (evt.type === 'planInbox' || evt.type === 'reconnect') {
          clearTimeout(timer.current);
          timer.current = setTimeout(load, 300); // coalesce bursts (a vote + a message)
        }
      });
      return () => {
        unsub();
        clearTimeout(timer.current);
        setVoted(null);
      };
    }, [load, subscribe])
  );

  const loadMore = useCallback(async () => {
    if (!data?.nextCursor || loadingMore) return;
    setLoadingMore(true);
    try {
      const more = await getPlansInbox(data.nextCursor);
      if (!alive.current) return;
      setData((d) => {
        const seen = new Set(d.plans.map((p) => p.id));
        return {
          ...d,
          plans: [...d.plans, ...more.plans.filter((p) => !seen.has(p.id))],
          nextCursor: more.nextCursor,
        };
      });
    } catch {
      // keep what we have; scrolling again retries
    } finally {
      if (alive.current) setLoadingMore(false);
    }
  }, [data, loadingMore]);

  const vote = useCallback(
    async (optionId) => {
      const live = voted || data?.livePoll;
      if (!live || live.myVote) return;
      setVoted({ ...live, myVote: optionId });
      try {
        const res = await votePlanPoll(live.planId, live.pollId, optionId);
        if (!alive.current) return;
        setVoted({ ...live, options: res.options, myVote: res.myVote, endsAt: res.endsAt });
      } catch (e) {
        if (!alive.current) return;
        setVoted(null);
        if (e?.response?.status === 409) load(); // ended meanwhile: drop the banner
        throw e;
      }
    },
    [voted, data, load]
  );

  return {
    data,
    error,
    loading: !data && !error,
    offline: !connected && Boolean(data),
    livePoll: voted || data?.livePoll || null,
    typingFor: (conversationId) => (conversationId ? typing[conversationId] : null),
    reload: load,
    loadMore,
    loadingMore,
    vote,
  };
}
