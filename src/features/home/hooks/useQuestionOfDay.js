import { useCallback, useEffect, useRef, useState } from 'react';
import { getQuestionOfDay, voteQuestion } from '../../../api/questionOfDay';

/**
 * Today's question, your vote and your streak. Voting is optimistic: the
 * results show at once with your vote counted, then settle on what the
 * server (or the bundled fallback) returns. A failed vote rolls back.
 */
export function useQuestionOfDay() {
  const [question, setQuestion] = useState(null);
  const [streak, setStreak] = useState({ count: 0, votedToday: false });
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const sending = useRef(false);
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    getQuestionOfDay()
      .then((r) => {
        if (!alive.current) return;
        setQuestion(r.question);
        setStreak(r.streak);
      })
      .catch((e) => console.warn('[qotd] load failed', e?.message)) // section stays hidden
      .finally(() => alive.current && setLoading(false));
    return () => {
      alive.current = false;
    };
  }, []);

  const vote = useCallback(
    async (optionId) => {
      if (!question || question.myVote || sending.current) return;
      sending.current = true;
      setFailed(false);
      const before = { question, streak };
      setQuestion({
        ...question,
        myVote: optionId,
        totalVotes: question.totalVotes + 1,
        options: question.options.map((o) =>
          o.id === optionId ? { ...o, votes: o.votes + 1 } : o
        ),
      });
      setStreak({
        count: streak.votedToday ? streak.count : streak.count + 1,
        votedToday: true,
      });
      try {
        const r = await voteQuestion(question, optionId);
        if (!alive.current) return;
        setQuestion((q) => ({
          ...r.question,
          commentCount: r.question.commentCount ?? q?.commentCount,
          options: keepImages(r.question, q),
        }));
        setStreak(r.streak);
      } catch {
        if (!alive.current) return;
        setQuestion(before.question);
        setStreak(before.streak);
        setFailed(true);
      } finally {
        sending.current = false;
      }
    },
    [question, streak]
  );

  // Quiet re-read (e.g. back from the discussion). Skips the first focus and
  // never overwrites a vote that's still being sent.
  const seen = useRef(false);
  const refresh = useCallback(() => {
    if (!seen.current) {
      seen.current = true;
      return;
    }
    if (sending.current) return;
    getQuestionOfDay()
      .then((r) => {
        if (!alive.current || sending.current) return;
        setQuestion((q) => ({ ...r.question, options: keepImages(r.question, q) }));
        setStreak(r.streak);
      })
      .catch(() => {});
  }, []);

  return { question, streak, loading, failed, vote, refresh };
}

// Keep the images already on screen so they don't flash on refresh.
const keepImages = (next, prev) =>
  next.options.map((o) => ({
    ...o,
    image: o.image || prev?.options.find((p) => p.id === o.id)?.image || null,
  }));
