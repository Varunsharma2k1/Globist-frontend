import { useEffect, useState } from 'react';
import { getTodaysFacts, localFacts } from '../../../api/placeFacts';

/**
 * Today's "Did you know?" facts. Starts with the bundled set so the strip
 * never waits on the network, then switches to the server's facts once
 * GET /facts/today answers (a new set every day at 6 AM IST).
 */
export function useTodaysFacts() {
  const [facts, setFacts] = useState(localFacts);
  useEffect(() => {
    let alive = true;
    getTodaysFacts()
      .then((f) => alive && f.length && setFacts(f))
      .catch(() => {}); // keep the bundled facts
    return () => {
      alive = false;
    };
  }, []);
  return facts;
}
