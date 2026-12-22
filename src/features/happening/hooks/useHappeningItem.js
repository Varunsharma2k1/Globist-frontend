import { useCallback, useEffect, useState } from 'react';
import { getHappeningItem } from '../../../api/home';

/**
 * One happening item's page data (GET /happening/:slug).
 * `missing`: the server says it's gone (404), e.g. an old shared link.
 */
export function useHappeningItem(slug) {
  const [data, setData] = useState(null);
  const [failed, setFailed] = useState(false);
  const [missing, setMissing] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true; // ignore a late answer after leaving the page
    setFailed(false);
    getHappeningItem(slug)
      .then((page) => {
        if (active) setData(page);
      })
      .catch((error) => {
        if (!active) return;
        if (error?.response?.status === 404) setMissing(true);
        else setFailed(true);
      });
    return () => {
      active = false;
    };
  }, [slug, attempt]);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);

  return { data, failed, missing, retry };
}
