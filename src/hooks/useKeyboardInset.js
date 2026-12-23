import { useEffect, useState } from 'react';
import { Keyboard, LayoutAnimation, Platform, Dimensions } from 'react-native';

// Android's navigation bar is at most this tall (sanity check, see below).
const MAX_NAV_BAR = 80;
const ANDROID_EASE_MS = 180;

/**
 * How much of the bottom of the screen the keyboard covers right now (0 when
 * hidden). For full-screen views that reach the bottom edge: pad the bottom
 * by this so a composer sits right on top of the keyboard.
 *
 * Used instead of <KeyboardAvoidingView>: this app draws edge to edge, so
 * Android doesn't resize the window, and KAV's offset depends on headers.
 * On Android the reported `height` leaves out the navigation bar, so it's
 * measured from the screen's bottom to the keyboard's top edge (`screenY`).
 * iOS animates the change with the keyboard's own timing; Android eases it.
 */
export function useKeyboardInset() {
  const [inset, setInset] = useState(0);
  useEffect(() => {
    const ios = Platform.OS === 'ios';
    const animate = (e) => {
      if (ios && e?.duration) {
        LayoutAnimation.configureNext({
          duration: e.duration,
          update: { type: LayoutAnimation.Types.keyboard },
        });
      } else if (!ios) {
        // Android only says so once the keyboard is fully up: ease the
        // composer onto it instead of jumping in a single frame.
        LayoutAnimation.configureNext({
          duration: ANDROID_EASE_MS,
          update: { type: LayoutAnimation.Types.easeOut },
        });
      }
    };
    const cover = ({ height, screenY }) => {
      if (ios) return height;
      const fromTop = Dimensions.get('screen').height - screenY;
      return fromTop >= height && fromTop <= height + MAX_NAV_BAR ? fromTop : height;
    };
    const show = Keyboard.addListener(ios ? 'keyboardWillShow' : 'keyboardDidShow', (e) => {
      animate(e);
      setInset(cover(e.endCoordinates));
    });
    const hide = Keyboard.addListener(ios ? 'keyboardWillHide' : 'keyboardDidHide', (e) => {
      animate(e);
      setInset(0);
    });
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  return inset;
}
