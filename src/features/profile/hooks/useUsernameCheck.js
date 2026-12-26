import { useEffect, useState } from 'react';
import { checkUsername } from '../../../api/auth';

const WAIT_MS = 300; // pause after the last keystroke before asking

/**
 * Checks a username while you type, like Instagram: a short pause after
 * you stop typing, then the server says if it's free.
 *
 * @param {string} username  what's in the box
 * @param {string} current   your username now (needs no check)
 * @returns {{ status: 'idle'|'checking'|'ok'|'bad', message?: string, suggestions?: string[] }}
 *   idle: unchanged · checking: asking · ok: free · bad: empty, taken or not allowed
 *   (taken / reserved come with up to 3 free names to tap instead)
 */
export function useUsernameCheck(username, current) {
  const [result, setResult] = useState({ status: 'idle' });

  useEffect(() => {
    const u = username.trim().toLowerCase();
    // Everyone keeps a username (the server refuses an empty one).
    if (!u) {
      setResult({ status: 'bad', message: 'Pick a username' });
      return undefined;
    }
    if (u === (current || '').toLowerCase()) {
      setResult({ status: 'idle' });
      return undefined;
    }
    // Too short / bad dots: say so at once, no need to ask the server.
    if (u.length < 3 || /^\.|\.$|\.\./.test(u)) {
      setResult({
        status: 'bad',
        message: '3–30 letters, numbers, "." or "_" (no dot at the ends)',
      });
      return undefined;
    }
    setResult({ status: 'checking' });
    // Typing on cancels the old question, so an old answer never shows.
    const abort = new AbortController();
    const timer = setTimeout(() => {
      checkUsername(u, abort.signal)
        .then((r) =>
          setResult(
            r.available
              ? { status: 'ok' }
              : { status: 'bad', message: r.message, suggestions: r.suggestions || [] }
          )
        )
        .catch(() => {
          // Offline etc.: don't block saving; the server checks again on Save.
          if (!abort.signal.aborted) setResult({ status: 'idle' });
        });
    }, WAIT_MS);
    return () => {
      clearTimeout(timer);
      abort.abort();
    };
  }, [username, current]);

  return result;
}

export default useUsernameCheck;
