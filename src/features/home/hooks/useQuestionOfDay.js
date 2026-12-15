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
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    getQuestionOfDay()
      .then((r) => {
        if (!alive.current) return;
        setQuestion(r.question);
        setStreak(r.streak);
      })
      .catch(() => {}); // the card simply stays hidden
    return () => {
      alive.current = false;
    };
  }, []);

  const vote = useCallback(
    async (optionId) => {
      if (!question || question.myVote) return;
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
        setQuestion((q) => ({ ...r.question, options: keepImages(r.question, q) }));
        setStreak(r.streak);
      } catch {
        if (!alive.current) return;
        setQuestion(before.question);
        setStreak(before.streak);
      }
    },
    [question, streak]
  );

  return { question, streak, vote };
}

// Keep the images already on screen so they don't flash on refresh.
const keepImages = (next, prev) =>
  next.options.map((o) => ({
    ...o,
    image: o.image || prev?.options.find((p) => p.id === o.id)?.image || null,
  }));
