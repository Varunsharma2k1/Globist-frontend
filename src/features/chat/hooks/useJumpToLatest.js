import { useCallback, useEffect, useRef, useState } from 'react';

const SHOW_AFTER = 320; // px scrolled up before the button shows
const sameId = (a, b) => String(a) === String(b);

/**
 * Scrolled up in a chat: a button back to the latest message, counting new
 * messages that arrived meanwhile. (The list is inverted: offset 0 = latest.)
 */
export function useJumpToLatest({ listRef, conversationId, subscribe, userId }) {
  const [away, setAway] = useState(false);
  const [newCount, setNewCount] = useState(0);
  const awayRef = useRef(false);

  const onScroll = useCallback((e) => {
    const far = e.nativeEvent.contentOffset.y > SHOW_AFTER;
    if (far !== awayRef.current) {
      awayRef.current = far;
      setAway(far);
      if (!far) setNewCount(0);
    }
  }, []);

  useEffect(() => {
    if (!conversationId) return undefined;
    return subscribe((evt) => {
      if (
        evt.type === 'message' &&
        sameId(evt.message.conversation, conversationId) &&
        !sameId(evt.message.sender, userId) &&
        awayRef.current
      ) {
        setNewCount((n) => n + 1);
      }
    });
  }, [conversationId, subscribe, userId]);

  const jump = useCallback(() => {
    listRef.current?.scrollToOffset({ offset: 0, animated: true });
    setNewCount(0);
  }, [listRef]);

  return { away, newCount, onScroll, jump };
}
