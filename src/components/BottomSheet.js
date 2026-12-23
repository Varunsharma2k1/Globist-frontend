import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Modal,
  Keyboard,
  Platform,
  LayoutAnimation,
  Animated,
  Easing,
  Pressable,
  StyleSheet,
  useWindowDimensions,
} from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { GestureHandlerRootView, GestureDetector } from 'react-native-gesture-handler';
import { useTheme } from '../hooks/useTheme';
import { useSheetDrag } from '../hooks/useSheetDrag';
import { RADIUS, SPACING } from '../theme';

const OPEN_MS = 300;
const CLOSE_MS = 240;
/** How long an open takes: e.g. focus a text field after this, not mid-slide. */
export const SHEET_OPEN_MS = OPEN_MS + 40;
/** How long a close takes: wait this long before an Alert or navigation. */
export const SHEET_CLOSE_MS = CLOSE_MS + 40;

/**
 * The app's bottom sheet: the dim backdrop fades while the sheet glides up
 * or down on the native driver (ease-out both ways), and it unmounts only
 * after the close has finished, so nothing jumps. Pull the handle down to
 * close (same feel as the reel sheets, see useSheetDrag); `dragBody` lets
 * the whole sheet be pulled when it has no scrolling content of its own.
 * Closes on the backdrop, the handle pull, and Android back.
 *
 * The stock <Modal animationType="slide"> moved the backdrop along with the
 * sheet, which looked abrupt; here the Modal itself never animates.
 *
 * `dismissible={false}`: a sheet that must be answered (no handle pull,
 * backdrop or Android back). `avoidKeyboard`: for sheets with a text field;
 * on iOS the sheet rises with the keyboard (Android's Modal window already
 * resizes for it).
 */
export default function BottomSheet({
  visible,
  onClose,
  children,
  dragBody = false,
  maxHeight = 0.9, // share of the screen
  dismissible = true,
  avoidKeyboard = false,
  style,
}) {
  const keyboard = useIosKeyboard(avoidKeyboard && visible);
  const close = dismissible ? onClose : NOOP;
  const { colors } = useTheme();
  const { height } = useWindowDimensions();
  const reduceMotion = useReducedMotion();
  const progress = useRef(new Animated.Value(0)).current; // 0 = hidden, 1 = open
  const [mounted, setMounted] = useState(visible);
  // Off screen until measured; the slide up starts once the real height is
  // known, so it never starts from a wrong spot and jumps.
  const [sheetH, setSheetH] = useState(height);
  const measured = useRef(false);
  const visibleRef = useRef(visible);
  visibleRef.current = visible;

  const open = () =>
    Animated.timing(progress, {
      toValue: 1,
      duration: reduceMotion ? 0 : OPEN_MS,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();

  useEffect(() => {
    if (visible) {
      setMounted(true);
      if (measured.current) open();
    } else {
      Animated.timing(progress, {
        toValue: 0,
        duration: reduceMotion ? 0 : CLOSE_MS,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start(() => {
        if (visibleRef.current) return;
        measured.current = false;
        setMounted(false);
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `open` only reads these
  }, [visible, progress, reduceMotion]);

  // Pull-down follows the finger; past 25% or a flick closes (then `visible`
  // goes false and the effect above finishes the job).
  const pullDown = useSheetDrag({ slide: progress, travel: sheetH, onClose: close });

  if (!mounted) return null;

  const translateY = progress.interpolate({ inputRange: [0, 1], outputRange: [sheetH, 0] });
  const handle = (
    <View style={styles.handleArea}>
      <View style={[styles.handle, { backgroundColor: colors.divider }]} />
    </View>
  );

  return (
    <Modal visible transparent animationType="none" statusBarTranslucent onRequestClose={close}>
      {/* A Modal is its own window: gestures inside need their own root. */}
      <GestureHandlerRootView style={styles.root}>
        <Animated.View style={[styles.backdrop, { opacity: progress }]}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={close}
            accessibilityLabel={dismissible ? 'Close' : undefined}
          />
        </Animated.View>
        <Animated.View
          onLayout={(e) => {
            setSheetH(e.nativeEvent.layout.height);
            if (!measured.current) {
              measured.current = true;
              if (visibleRef.current) open();
            }
          }}
          style={[
            styles.sheet,
            { backgroundColor: colors.background, maxHeight: height * maxHeight },
            keyboard ? { marginBottom: keyboard } : null,
            { transform: [{ translateY }] },
            style,
          ]}
        >
          {!dismissible ? (
            children
          ) : dragBody ? (
            <GestureDetector gesture={pullDown('body')}>
              <View>
                {handle}
                {children}
              </View>
            </GestureDetector>
          ) : (
            <>
              <GestureDetector gesture={pullDown('handle')}>{handle}</GestureDetector>
              {children}
            </>
          )}
        </Animated.View>
      </GestureHandlerRootView>
    </Modal>
  );
}

const NOOP = () => {};

/**
 * For sheets opened by a value (`<Sheet item={x}>`, null = closed): the last
 * non-null value, so the content stays put while the sheet glides away
 * instead of going blank the moment the value is cleared.
 */
export function useHeldValue(value) {
  const held = useRef(value);
  if (value) held.current = value;
  return held.current;
}

/** iOS: how much the keyboard covers (0 when hidden or when `on` is false), eased with it. */
function useIosKeyboard(on) {
  const [h, setH] = useState(0);
  useEffect(() => {
    if (!on || Platform.OS !== 'ios') return undefined;
    const ease = (e) =>
      e?.duration &&
      LayoutAnimation.configureNext({
        duration: e.duration,
        update: { type: LayoutAnimation.Types.keyboard },
      });
    const show = Keyboard.addListener('keyboardWillShow', (e) => {
      ease(e);
      setH(e.endCoordinates.height);
    });
    const hide = Keyboard.addListener('keyboardWillHide', (e) => {
      ease(e);
      setH(0);
    });
    return () => {
      show.remove();
      hide.remove();
      setH(0);
    };
  }, [on]);
  return h;
}

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: 'flex-end' },
  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(0,0,0,0.4)' },
  sheet: {
    borderTopLeftRadius: RADIUS.lg,
    borderTopRightRadius: RADIUS.lg,
    width: '100%',
    maxWidth: 520,
    alignSelf: 'center',
    overflow: 'hidden',
  },
  // Tall enough to grab comfortably.
  handleArea: { paddingTop: SPACING.sm, paddingBottom: SPACING.xs, alignItems: 'center' },
  handle: { width: 40, height: 4, borderRadius: 2 },
});
