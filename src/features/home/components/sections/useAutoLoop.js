import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo } from 'react-native';
import { useIsFocused } from '@react-navigation/native';

const EVERY_MS = 3500; // auto-advance pace

/**
 * Auto-advancing loop for Home's horizontal strips (Trips this week,
 * Happening now): every few seconds the next card slides in, forever.
 * Render the list twice (see `copies`); on reaching the copy of the first
 * card it hops back (invisibly, same content) to the real one. Pauses while
 * a finger is on it, when Home isn't focused, and with Reduce Motion.
 * Works with a ScrollView or a FlatList ref.
 *
 * @param {number} count  items in the list (not doubled)
 * @param {number} step   one card + the gap (the snap interval)
 */
export function useAutoLoop(count, step) {
  const ref = useRef(null);
  const index = useRef(0);
  const touching = useRef(false);
  const focused = useIsFocused();
  const [reduce, setReduce] = useState(false);
  const loop = count > 1;

  const go = (x, animated) => {
    const r = ref.current;
    if (!r) return;
    if (r.scrollToOffset) r.scrollToOffset({ offset: x, animated });
    else r.scrollTo({ x, animated });
  };

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduce, () => {});
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduce);
    return () => sub.remove();
  }, []);

  // The list changed (refresh, new items): start again from the first card.
  useEffect(() => {
    index.current = 0;
    go(0, false);
  }, [count]);

  useEffect(() => {
    if (!loop || !focused || reduce) return undefined;
    const id = setInterval(() => {
      if (touching.current || !ref.current) return;
      let i = index.current;
      if (i >= count) {
        i -= count; // on the copy: hop back to the real card first
        go(i * step, false);
      }
      index.current = i + 1;
      go(index.current * step, true);
    }, EVERY_MS);
    return () => clearInterval(id);
  }, [loop, focused, reduce, count, step]);

  // After a swipe: remember where it stopped (back onto the real cards if on the copy).
  const settle = (x) => {
    let i = Math.round(x / step);
    if (loop && i >= count) {
      i -= count;
      go(i * step, false);
    }
    index.current = i;
  };

  return {
    loop,
    /** [0] or [0, 1]: render the list once per copy; copy 1 is the loop's double. */
    copies: loop ? [0, 1] : [0],
    scrollProps: {
      ref,
      onScrollBeginDrag: () => {
        touching.current = true;
      },
      onScrollEndDrag: () => {
        touching.current = false;
      },
      onMomentumScrollEnd: (e) => settle(e.nativeEvent.contentOffset.x),
    },
  };
}
