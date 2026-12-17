import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Dimensions, Keyboard, Platform, ScrollView, TextInput } from 'react-native';

const GAP_ABOVE_KEYBOARD = 16;

/**
 * A ScrollView that keeps whatever field you're typing in right above the
 * keyboard (like WhatsApp / Instagram forms). Drop-in replacement for
 * ScrollView; no per-field wiring and no KeyboardAvoidingView needed.
 *
 * How: when the keyboard opens it adds the keyboard's height as bottom
 * padding (so there's room to scroll), finds the focused TextInput, measures
 * where it really is on screen and scrolls just enough to lift it above the
 * keyboard. Tapping another field while the keyboard is open does the same.
 */
export default function KeyboardAwareScrollView({
  children,
  contentContainerStyle,
  onScroll,
  extraGap = GAP_ABOVE_KEYBOARD,
  ...rest
}) {
  const scrollRef = useRef(null);
  const scrollY = useRef(0);
  const keyboardTop = useRef(null); // screen Y where the keyboard starts, null when hidden
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  // Read through a ref so a gap that changes while typing (e.g. a field that
  // shows suggestions under itself asks for more room) is used by timers
  // that were already scheduled.
  const gapRef = useRef(extraGap);
  gapRef.current = extraGap;

  const revealFocused = useCallback(() => {
    const input = TextInput.State.currentlyFocusedInput?.();
    const kbTop = keyboardTop.current;
    if (!input || kbTop == null || !scrollRef.current) return;
    input.measureInWindow((x, y, width, height) => {
      const gap = gapRef.current;
      const fieldBottom = y + height + gap;
      const overlap = fieldBottom - kbTop;
      if (overlap > 0) {
        scrollRef.current?.scrollTo({ y: scrollY.current + overlap, animated: true });
      } else if (y < 0) {
        scrollRef.current?.scrollTo({
          y: Math.max(0, scrollY.current + y - gap),
          animated: true,
        });
      }
    });
  }, []);

  useEffect(() => {
    const showEvt = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvt = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const timers = [];
    const later = (ms) => timers.push(setTimeout(revealFocused, ms));

    const onShow = (e) => {
      const { height } = e.endCoordinates;
      // The keyboard's top edge, from the bottom of the window (the same
      // coordinates measureInWindow gives the field in).
      keyboardTop.current = Dimensions.get('window').height - height;
      setKeyboardHeight(height);
      // Wait for the padding to apply and the keyboard to finish sliding up.
      later(Platform.OS === 'ios' ? 300 : 80);
    };
    const show = Keyboard.addListener(showEvt, onShow);
    // iOS: check once more when the keyboard has fully arrived. If the first
    // check came too early (the page was still laying out), this one lifts
    // the field; if it already fits, it does nothing.
    const shown =
      Platform.OS === 'ios' ? Keyboard.addListener('keyboardDidShow', () => later(50)) : null;
    const hide = Keyboard.addListener(hideEvt, () => {
      keyboardTop.current = null;
      setKeyboardHeight(0);
    });
    return () => {
      timers.forEach(clearTimeout);
      show.remove();
      shown?.remove();
      hide.remove();
    };
  }, [revealFocused]);

  const handleScroll = (e) => {
    scrollY.current = e.nativeEvent.contentOffset.y;
    onScroll?.(e);
  };

  // Switching fields while the keyboard is already open (twice: right after
  // the tap, and again once the new field's keyboard has settled).
  const handleTouchEnd = () => {
    if (keyboardTop.current == null) return;
    setTimeout(revealFocused, 120);
    setTimeout(revealFocused, 400);
  };

  return (
    <ScrollView
      ref={scrollRef}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
      scrollEventThrottle={16}
      {...rest}
      onScroll={handleScroll}
      onTouchEnd={handleTouchEnd}
      contentContainerStyle={[
        contentContainerStyle,
        keyboardHeight ? { paddingBottom: keyboardHeight + extraGap } : null,
      ]}
    >
      {children}
    </ScrollView>
  );
}
