import { useCallback, useRef } from 'react';
import { Animated, Easing, Keyboard } from 'react-native';
import { Gesture } from 'react-native-gesture-handler';

// Pull past this share of the sheet's height and let go → it closes.
const CLOSE_DRAG_SHARE = 0.25;
// …or flick down faster than this (pixels per second), however short.
const CLOSE_SPEED = 800;
// Release animation limits, so a slow drop isn't sluggish and a fast flick
// isn't a jump cut.
const MIN_CLOSE_MS = 90;
const MAX_CLOSE_MS = 220;

/**
 * Pull-down-to-close for a bottom sheet, Instagram-style. Shared by the
 * comments sheet and the share sheet so both feel exactly the same:
 *
 *  - the sheet follows your finger from the moment it moves down,
 *  - let go far enough (25%) or flick down → it carries on down at the
 *    speed of your flick and closes,
 *  - otherwise it glides back up,
 *  - pulling UP never moves the sheet (that scrolls the list instead),
 *  - pulling sideways never moves it either (the apps row scrolls).
 *
 * Usage:
 *   const pullDown = useSheetDrag({ slide, travel, onClose });
 *   <GestureDetector gesture={pullDown()}>          header: always
 *   <GestureDetector gesture={pullDown(listAtTop)}> list: only at the top
 *
 * @param {object} opts
 * @param {Animated.Value} opts.slide  0 = closed (off screen), 1 = open
 * @param {number} opts.travel         px the sheet moves from open to closed
 * @param {() => void} opts.onClose    tells the parent the sheet is closed
 * @returns {(enabled?: boolean) => import('react-native-gesture-handler').PanGesture}
 */
export function useSheetDrag({ slide, travel, onClose }) {
  // Where the sheet was when the finger came down (it may still be moving).
  const startValue = useRef(1);

  const closeFrom = useCallback(
    (velocityY) => {
      // Finish the way the finger was going: the faster the flick, the
      // quicker it leaves (time = distance left / speed, within limits).
      slide.stopAnimation((now) => {
        const pxLeft = Math.max(0, now) * travel;
        const speed = Math.max(velocityY, CLOSE_SPEED * 1.5); // px per second
        const duration = Math.min(MAX_CLOSE_MS, Math.max(MIN_CLOSE_MS, (pxLeft / speed) * 1000));
        Animated.timing(slide, {
          toValue: 0,
          duration,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }).start(() => onClose());
      });
    },
    [slide, travel, onClose]
  );

  return useCallback(
    (enabled = true) =>
      Gesture.Pan()
        // The callbacks run as normal JS, so they can use Animated directly.
        .runOnJS(true)
        .enabled(enabled)
        .activeOffsetY(8) // starts once the finger has moved 8px DOWN…
        .failOffsetY(-8) // …never when it moves up (that scrolls the list)
        .failOffsetX([-14, 14]) // …nor sideways (the apps row scrolls)
        .onStart(() => {
          slide.stopAnimation((v) => {
            startValue.current = Math.min(1, v);
          });
          Keyboard.dismiss();
        })
        .onUpdate((e) => {
          // Follow the finger: 0px dragged = where it started, `travel` = gone.
          const dragged = Math.max(0, e.translationY);
          slide.setValue(Math.max(0, startValue.current - dragged / travel));
        })
        .onEnd((e, success) => {
          const farEnough = e.translationY > travel * CLOSE_DRAG_SHARE;
          const fastEnough = e.velocityY > CLOSE_SPEED;
          if (success && (farEnough || fastEnough)) {
            closeFrom(e.velocityY);
          } else {
            // Not far enough: glide back up, no bounce.
            Animated.spring(slide, {
              toValue: 1,
              bounciness: 0,
              speed: 18,
              useNativeDriver: true,
            }).start();
          }
        }),
    [slide, travel, closeFrom]
  );
}

export default useSheetDrag;
