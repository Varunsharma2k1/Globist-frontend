import React, { Fragment, useEffect, useLayoutEffect, useReducer, useRef } from 'react';
import { StyleSheet, View } from 'react-native';

/**
 * Draws something on top of the whole app, inside the app's OWN window.
 *
 * Why not React Native's <Modal>? On Android a Modal opens a separate
 * window. The app hides Android's navigation bar (useImmersiveNavBar), but a
 * new window starts with it showing; React Native hides it again only once
 * the window is up. So every Modal opened with a flick: the bar appeared,
 * the layout jumped, then settled. Drawing in the same window avoids that.
 *
 * Usage:
 *   <PortalHost />            once, near the root (App.js), above the screens
 *   <Portal><Sheet /></Portal> anywhere: Sheet is drawn by the host, on top
 *
 * The children are rendered inside the host, so they see the providers
 * around the host (theme, safe area, navigation), not the ones around the
 * <Portal>. Anything else they need, pass in as props.
 */

const entries = new Map(); // portal key → its children, in the order they opened
const hosts = new Set(); // re-render functions of the mounted host(s)
let nextKey = 0;
const notify = () => hosts.forEach((rerender) => rerender());

export function Portal({ children }) {
  const key = useRef(null);
  if (key.current === null) key.current = `portal-${(nextKey += 1)}`;

  // After every render, hand the latest children to the host (no deps on
  // purpose: the host must see every update, e.g. a new comment).
  useLayoutEffect(() => {
    entries.set(key.current, children);
    notify();
  });

  // Gone from the screen: take it off the host.
  useEffect(() => {
    const k = key.current;
    return () => {
      entries.delete(k);
      notify();
    };
  }, []);

  return null;
}

export function PortalHost() {
  const [, rerender] = useReducer((n) => n + 1, 0);

  useEffect(() => {
    hosts.add(rerender);
    rerender(); // pick up anything opened before the host mounted
    return () => hosts.delete(rerender);
  }, []);

  if (!entries.size) return null;
  return (
    // box-none: the host itself never blocks touches, only what's drawn in it.
    <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
      {[...entries].map(([key, children]) => (
        <Fragment key={key}>{children}</Fragment>
      ))}
    </View>
  );
}
