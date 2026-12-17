import { useEffect, useRef, useState } from 'react';
import { Dimensions, Keyboard, Platform } from 'react-native';

// Android: the keyboard's real top edge may sit at most this far above what
// its reported height says (the navigation bar Android leaves out). Anything
// further off is treated as a bad reading and ignored.
const MAX_NAV_BAR = 80;

/**
 * How much of the screen the keyboard covers, measured from the very bottom
 * edge (0 when it's hidden). Same maths as the comments sheet, which is
 * proven on real phones:
 *
 *   - iOS: the reported height is exactly right.
 *   - Android: the reported height leaves out the navigation bar under the
 *     keyboard, but sheets drawn through a Portal reach the screen's bottom
 *     edge. So we use `screenY` (where the keyboard's top edge really is)
 *     and measure from the bottom of the full-screen box to that edge.
 *
 * `rootHeightRef` (optional): a ref holding the height of the full-screen box
 * the sheet sits in. Defaults to the screen height.
 *
 * iOS reports just before the keyboard moves ("will"), Android only after
 * ("did"), so each platform listens to the event it has.
 */
export function useKeyboardHeight(rootHeightRef) {
  const [height, setHeight] = useState(0);
  const fallbackRoot = useRef(Dimensions.get('screen').height);
  const root = rootHeightRef || fallbackRoot;

  useEffect(() => {
    const ios = Platform.OS === 'ios';
    const androidCover = ({ height: reported, screenY }) => {
      const fromBottom = root.current - screenY;
      const believable = fromBottom >= reported && fromBottom <= reported + MAX_NAV_BAR;
      return believable ? fromBottom : reported;
    };
    const show = Keyboard.addListener(ios ? 'keyboardWillShow' : 'keyboardDidShow', (e) =>
      setHeight(ios ? e.endCoordinates.height : androidCover(e.endCoordinates))
    );
    const hide = Keyboard.addListener(ios ? 'keyboardWillHide' : 'keyboardDidHide', () =>
      setHeight(0)
    );
    return () => {
      show.remove();
      hide.remove();
    };
  }, [root]);

  return height;
}

export default useKeyboardHeight;
