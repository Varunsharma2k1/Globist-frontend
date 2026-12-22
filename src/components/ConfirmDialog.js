import React, { useEffect, useReducer } from 'react';
import { View, Text, Pressable, BackHandler, StyleSheet } from 'react-native';
import { useTheme } from '../hooks/useTheme';
import { SPACING, RADIUS, FONTS, LAYOUT } from '../theme';

/**
 * A "Are you sure?" dialog in the app's own look (light and dark), instead
 * of the system's white Alert.
 *
 *   const ok = await confirmDialog({
 *     title: 'Leave Spiti & Ladakh Riders?',
 *     message: "You'll stop seeing it in your Inbox.",
 *     confirmLabel: 'Leave',
 *   });
 *   if (ok) leave();
 *
 * Just information, one button? Pass cancelLabel: null:
 *   confirmDialog({ title: 'How it works', message: '…', confirmLabel: 'Got it', cancelLabel: null });
 *
 * Shows at once in the middle of the screen (no animation). Buttons are
 * black and white only: the confirm button is black on light, white on dark.
 * Resolves true on confirm, false on Cancel / tap outside / Android back.
 * Drawn by <ConfirmDialogHost />, mounted once in App.js above the screens.
 */

let current = null; // { options, resolve } of the dialog on screen, or null
const hosts = new Set();
const notify = () => hosts.forEach((rerender) => rerender());

export function confirmDialog(options) {
  return new Promise((resolve) => {
    current?.resolve(false); // a new dialog replaces one still open
    current = { options, resolve };
    notify();
  });
}

function close(result) {
  const open = current;
  current = null;
  notify();
  open?.resolve(result);
}

export function ConfirmDialogHost() {
  const [, rerender] = useReducer((n) => n + 1, 0);
  useEffect(() => {
    hosts.add(rerender);
    return () => hosts.delete(rerender);
  }, []);

  // Android back button = Cancel while a dialog is open.
  const isOpen = Boolean(current);
  useEffect(() => {
    if (!isOpen) return undefined;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      close(false);
      return true;
    });
    return () => sub.remove();
  }, [isOpen]);

  if (!current) return null;
  return <Dialog {...current.options} />;
}

function Dialog({ title, message, confirmLabel = 'OK', cancelLabel = 'Cancel' }) {
  const { colors, resolvedScheme } = useTheme();
  const styles = getStyles(colors);
  const dark = resolvedScheme === 'dark';
  const confirmBg = dark ? '#FFFFFF' : '#000000';
  const confirmFg = dark ? '#000000' : '#FFFFFF';
  // Full screen, drawn over the app in its own window (no Modal: it can
  // flicker on Android). Note: absoluteFill, not absoluteFillObject, which
  // React Native 0.88 removed; spreading it gave nothing and the card sat
  // at the top of the screen.
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
      <View style={styles.backdrop}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={() => close(false)}
          accessibilityLabel={cancelLabel || confirmLabel}
        />
      </View>
      <View style={styles.center} pointerEvents="box-none">
        <View style={styles.card} accessibilityViewIsModal accessibilityRole="alert">
          <Text style={styles.title}>{title}</Text>
          {message ? <Text style={styles.message}>{message}</Text> : null}
          <View style={styles.buttons}>
            {/* cancelLabel: null → an information dialog with one button. */}
            {cancelLabel ? (
              <Pressable
                onPress={() => close(false)}
                style={({ pressed }) => [styles.btn, styles.cancel, pressed && styles.pressed]}
                accessibilityRole="button"
              >
                <Text style={[styles.btnText, { color: confirmBg }]}>{cancelLabel}</Text>
              </Pressable>
            ) : null}
            <Pressable
              onPress={() => close(true)}
              style={({ pressed }) => [
                styles.btn,
                { backgroundColor: confirmBg },
                pressed && styles.pressed,
              ]}
              accessibilityRole="button"
            >
              <Text style={[styles.btnText, { color: confirmFg }]}>{confirmLabel}</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </View>
  );
}

function getStyles(colors) {
  return StyleSheet.create({
    backdrop: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(0,0,0,0.55)' },
    center: {
      ...StyleSheet.absoluteFill,
      alignItems: 'center',
      justifyContent: 'center',
      padding: SPACING.lg,
    },
    card: {
      width: '100%',
      maxWidth: Math.min(360, LAYOUT.contentMaxWidth),
      backgroundColor: colors.surface,
      borderRadius: RADIUS.lg,
      padding: SPACING.lg,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: colors.divider,
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: 12 },
      shadowOpacity: 0.25,
      shadowRadius: 24,
      elevation: 12,
    },
    title: { ...FONTS.heading, fontSize: 19, lineHeight: 25, color: colors.ink },
    message: {
      ...FONTS.body,
      fontSize: 15,
      lineHeight: 21,
      color: colors.textMuted,
      marginTop: SPACING.sm,
    },
    buttons: { flexDirection: 'row', gap: SPACING.sm, marginTop: SPACING.lg },
    btn: {
      flex: 1,
      minHeight: 46,
      borderRadius: RADIUS.pill,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: SPACING.md,
    },
    cancel: { backgroundColor: colors.surfaceMuted },
    pressed: { opacity: 0.8, transform: [{ scale: 0.98 }] },
    btnText: { ...FONTS.heading, fontSize: 15, lineHeight: 20 },
  });
}
