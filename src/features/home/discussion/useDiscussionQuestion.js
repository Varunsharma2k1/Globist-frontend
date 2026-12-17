import { useEffect, useState } from 'react';
import { getQuestionOfDay } from '../../../api/questionOfDay';

/**
 * The question a discussion is about. From Home it's passed in whole; from
 * a mention notification only its id comes, so today's question is loaded
 * and used if it's the same one (older threads are closed).
 * → { question, state: 'ready' | 'loading' | 'closed' }
 */
export function useDiscussionQuestion(params = {}) {
  const given = params.question;
  const [loaded, setLoaded] = useState(null);
  const [state, setState] = useState(given ? 'ready' : 'loading');

  useEffect(() => {
    if (given || !params.questionId) {
      if (!given) setState('closed');
      return undefined;
    }
    let alive = true;
    getQuestionOfDay()
      .then(({ question }) => {
        if (!alive) return;
        const same =
          question?.source === 'server' && String(question.id) === String(params.questionId);
        setLoaded(same ? question : null);
        setState(same ? 'ready' : 'closed');
      })
      .catch(() => alive && setState('closed'));
    return () => {
      alive = false;
    };
  }, [given, params.questionId]);

  return { question: given || loaded, state };
}
