import React, { useMemo, useRef } from 'react';
import { StyleSheet } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { Reply } from 'lucide-react-native';
import { useTheme } from '../../../hooks/useTheme';
import { tapLight } from '../../../utils/haptics';

const TRIGGER = 56; // pull this far right to reply
const MAX = 84;

/**
 * Pull a message to the right to reply to it (WhatsApp-style): a reply
 * arrow fades in behind it, a tick of haptics says "got it", and it glides
 * back. Only a sideways pull starts it; scrolling the chat is untouched.
 */
export default function SwipeToReply({ onReply, enabled = true, children }) {
  const { colors } = useTheme();
  const x = useSharedValue(0);
  const armed = useSharedValue(false);
  const replyRef = useRef(onReply);
  replyRef.current = onReply;

  const gesture = useMemo(() => {
    const fire = () => replyRef.current?.();
    return Gesture.Pan()
      .activeOffsetX(14) // rightwards only
      .failOffsetX(-14)
      .failOffsetY([-10, 10])
      .onUpdate((e) => {
        const v = Math.max(0, Math.min(MAX, e.translationX * 0.7));
        x.value = v;
        if (!armed.value && v >= TRIGGER) {
          armed.value = true;
          scheduleOnRN(tapLight);
        } else if (armed.value && v < TRIGGER) {
          armed.value = false;
        }
      })
      .onFinalize(() => {
        if (armed.value) scheduleOnRN(fire);
        armed.value = false;
        x.value = withTiming(0, { duration: 200, easing: Easing.out(Easing.cubic) });
      });
  }, [x, armed]);

  const rowStyle = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
  const iconStyle = useAnimatedStyle(() => ({
    opacity: interpolate(x.value, [12, TRIGGER], [0, 1], 'clamp'),
    transform: [{ scale: interpolate(x.value, [12, TRIGGER], [0.5, 1], 'clamp') }],
  }));

  if (!enabled) return children;
  return (
    <GestureDetector gesture={gesture}>
      <Animated.View>
        <Animated.View style={[styles.icon, { backgroundColor: colors.surfaceMuted }, iconStyle]}>
          <Reply size={16} color={colors.ink} />
        </Animated.View>
        <Animated.View style={rowStyle}>{children}</Animated.View>
      </Animated.View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  icon: {
    position: 'absolute',
    left: 4,
    top: '50%',
    marginTop: -14,
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
