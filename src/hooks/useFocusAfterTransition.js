import { useEffect, useRef } from 'react';

// Fallback if the transition event never comes (e.g. Reduce Motion fades).
const FALLBACK_MS = 600;

/**
 * Keyboard up only once a screen has finished sliding in. With `autoFocus`
 * it rose mid-slide, and on Android that resizes the window while the page
 * is still moving, so opening the screen looked like a glitch.
 *
 *   const inputRef = useFocusAfterTransition(navigation, wantKeyboard);
 *   <Input inputRef={inputRef} ... />
 *
 * @param {object} navigation  the screen's navigation prop
 * @param {boolean} enabled    false: never focus (e.g. opened with a query)
 * @returns {React.MutableRefObject} pass to the text field's ref
 */
export function useFocusAfterTransition(navigation, enabled) {
  const inputRef = useRef(null);
  useEffect(() => {
    if (!enabled) return undefined;
    let done = false;
    const focus = () => {
      if (done) return;
      done = true;
      inputRef.current?.focus();
    };
    const off = navigation.addListener('transitionEnd', (e) => {
      if (!e.data?.closing) focus();
    });
    const timer = setTimeout(focus, FALLBACK_MS);
    return () => {
      done = true;
      off();
      clearTimeout(timer);
    };
  }, [navigation, enabled]);
  return inputRef;
}

export default useFocusAfterTransition;
