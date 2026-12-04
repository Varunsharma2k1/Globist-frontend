import React, { useCallback, useEffect, useRef } from 'react';
import { Animated } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useReducedMotion } from '../theme/apple';

/**
 * Wraps a tab screen so it fades and rises in a few points when the user
 * switches to it from the tab bar. Coming back from a pushed stack screen
 * (e.g. Profile → My Trips → back) does NOT replay it: the screen stayed
 * mounted, so it should reappear exactly as it was. Native-driver opacity + translate only,
 * so it costs nothing on the JS thread.
 */
export function withFocusFade(Screen) {
  function Faded(props) {
    const v = useRef(new Animated.Value(1)).current;
    const fromTabPress = useRef(false);
    const reduceMotion = useReducedMotion();
    const { navigation } = props;
    useEffect(
      () =>
        navigation?.addListener?.('tabPress', () => {
          fromTabPress.current = true;
        }),
      [navigation]
    );
    useFocusEffect(
      useCallback(() => {
        if (!fromTabPress.current) return;
        fromTabPress.current = false;
        if (reduceMotion) return; // Reduce Motion: tabs just appear
        v.setValue(0);
        Animated.spring(v, { toValue: 1, useNativeDriver: true, speed: 18, bounciness: 0 }).start();
      }, [v, reduceMotion])
    );
    return (
      <Animated.View
        style={{
          flex: 1,
          opacity: v.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] }),
          transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) }],
        }}
      >
        <Screen {...props} />
      </Animated.View>
    );
  }
  Faded.displayName = `FocusFade(${Screen.displayName || Screen.name || 'Screen'})`;
  return Faded;
}
