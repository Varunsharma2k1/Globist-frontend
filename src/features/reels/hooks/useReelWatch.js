import { useEffect } from 'react';
import { recordTape } from '../../taste/taste';
import { recordView } from '../../../api/engagement';

const WATCH_AFTER_MS = 3000;

/**
 * A tape on screen for ~3 s counts as a watch (skipped tapes don't):
 *  - recordTape learns what this person enjoys ("Because you watched …");
 *    a like counts double;
 *  - recordView adds 1 to the tape's view count (sent to the server in
 *    batches, see api/engagement.js).
 *
 * @param {Object} reel
 * @param {boolean} isActive - this tape is the one on screen
 * @param {boolean} liked
 */
export function useReelWatch(reel, isActive, liked) {
  useEffect(() => {
    if (!isActive) return undefined;
    const t = setTimeout(() => {
      recordTape(reel, 1);
      recordView(reel._id);
    }, WATCH_AFTER_MS);
    return () => clearTimeout(t);
  }, [isActive, reel]);

  useEffect(() => {
    if (liked) recordTape(reel, 2);
    // only when it turns liked
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [liked]);
}

export default useReelWatch;
