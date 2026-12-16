import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, useWindowDimensions } from 'react-native';
import { BlurView } from 'expo-blur';
import Avatar from '../../../components/Avatar';
import { Portal } from '../../../components/Portal';
import { spring } from '../../../theme/apple';

const MAX_SIZE = 320;
const IN = { ...spring(0.82, 0.38), useNativeDriver: true }; // a little give, like Instagram
const OUT_MS = 160;

/**
 * Your profile photo, big, over a blurred page (like Instagram's long-press
 * on a profile photo). It springs up from small; tap anywhere to close.
 * With no photo, it shows the big black-and-white silhouette.
 *
 *   <PhotoViewer uri={user.avatar} name={user.name} visible={open} onClose={() => setOpen(false)} />
 */
export default function PhotoViewer({ uri, name, visible, onClose }) {
  const { width } = useWindowDimensions();
  const size = Math.min(width * 0.78, MAX_SIZE);
  const fade = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(0.4)).current;

  useEffect(() => {
    if (!visible) return;
    fade.setValue(0);
    scale.setValue(0.4);
    Animated.parallel([
      Animated.timing(fade, { toValue: 1, duration: 180, useNativeDriver: true }),
      Animated.spring(scale, { ...IN, toValue: 1 }),
    ]).start();
  }, [visible, fade, scale]);

  const close = () => {
    const easing = Easing.in(Easing.cubic);
    Animated.parallel([
      Animated.timing(fade, { toValue: 0, duration: OUT_MS, easing, useNativeDriver: true }),
      Animated.timing(scale, { toValue: 0.6, duration: OUT_MS, easing, useNativeDriver: true }),
    ]).start(onClose);
  };

  if (!visible) return null;
  return (
    <Portal>
      <Animated.View style={[StyleSheet.absoluteFill, { opacity: fade }]}>
        <Pressable
          style={styles.fill}
          onPress={close}
          accessibilityRole="button"
          accessibilityLabel="Close photo"
        >
          <BlurView intensity={40} tint="dark" style={StyleSheet.absoluteFill} />
          <Animated.View style={[styles.dim, StyleSheet.absoluteFill]} />
          <Animated.View style={{ transform: [{ scale }] }}>
            <Avatar uri={uri} size={size} accessibilityLabel={`${name || 'Your'} profile photo`} />
          </Animated.View>
          {name ? <Text style={styles.name}>{name}</Text> : null}
        </Pressable>
      </Animated.View>
    </Portal>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  dim: { backgroundColor: 'rgba(0,0,0,0.55)' },
  name: {
    marginTop: 22,
    color: 'rgba(255,255,255,0.85)',
    fontSize: 15,
    fontWeight: '600',
    letterSpacing: 0.2,
  },
});
