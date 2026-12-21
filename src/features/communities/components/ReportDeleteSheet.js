import React, { useEffect, useRef } from 'react';
import { View, Text, Pressable, Animated, BackHandler, Alert, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Flag, Trash2 } from 'lucide-react-native';
import { Portal } from '../../../components/Portal';
import { useTheme } from '../../../hooks/useTheme';
import { REPORT_REASONS } from '../../../data/communities';
import { SPACING, RADIUS, FONTS } from '../../../theme';

/**
 * The "…" menu for a post or comment, as a bottom sheet.
 *   - Your own   → "Delete", then a confirm (it can't be undone).
 *   - Someone's  → "Report", with the reasons to pick from.
 *   - A moderator, on someone's → `modActions` instead (Pin, Remove, Ban…):
 *       [{ label, icon, destructive?, confirm?: { title, message, button }, onPress }]
 *     An action with `confirm` asks first.
 *
 * Drawn with <Portal> (over the whole app, same window) instead of <Modal>,
 * which flickers on Android (see components/Portal).
 *
 *   <ReportDeleteSheet
 *     visible={open}
 *     kind="post"                 // or "comment": only changes the words
 *     isMine={post.isMine}
 *     onClose={() => setOpen(false)}
 *     onDelete={() => deletePost(post.id)}
 *     onReport={(reason) => reportPost(post.id, reason)}
 *   />
 */
export default function ReportDeleteSheet({
  visible,
  kind,
  isMine,
  modActions,
  onClose,
  onDelete,
  onReport,
}) {
  if (!visible) return null;
  return (
    <Portal>
      <Sheet
        kind={kind}
        isMine={isMine}
        modActions={modActions}
        onClose={onClose}
        onDelete={onDelete}
        onReport={onReport}
      />
    </Portal>
  );
}

function Sheet({ kind, isMine, modActions, onClose, onDelete, onReport }) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const styles = getStyles(colors);

  // Slide up from the bottom when it opens.
  const rise = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(rise, { toValue: 1, duration: 220, useNativeDriver: true }).start();
  }, [rise]);
  const slide = {
    opacity: rise,
    transform: [{ translateY: rise.interpolate({ inputRange: [0, 1], outputRange: [40, 0] }) }],
  };

  // Closing without picking anything (tap outside, Cancel, Android back):
  // play the opening slide in reverse, then take the sheet away.
  const closing = useRef(false);
  const dismiss = () => {
    if (closing.current) return;
    closing.current = true;
    Animated.timing(rise, { toValue: 0, duration: 200, useNativeDriver: true }).start(() =>
      onClose()
    );
  };

  // Android back button closes the sheet instead of leaving the screen.
  const dismissRef = useRef(dismiss);
  dismissRef.current = dismiss;
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      dismissRef.current();
      return true;
    });
    return () => sub.remove();
  }, []);

  const askDelete = () => {
    onClose();
    Alert.alert(`Delete this ${kind}?`, `It will be removed for everyone. This can't be undone.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: onDelete },
    ]);
  };

  const runModAction = (action) => {
    onClose();
    if (!action.confirm) return action.onPress();
    const { title, message, button } = action.confirm;
    Alert.alert(title, message, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: button,
        style: action.destructive ? 'destructive' : 'default',
        onPress: action.onPress,
      },
    ]);
  };

  const pickReason = async (reason) => {
    onClose();
    const done = await onReport(reason);
    if (done) {
      Alert.alert(
        'Thanks for reporting',
        `You won't see this ${kind} any more. If others report it too, it's hidden for review.`
      );
    }
  };

  return (
    <View style={StyleSheet.absoluteFill}>
      <Animated.View style={[StyleSheet.absoluteFill, { opacity: rise }]}>
        <Pressable style={styles.backdrop} onPress={dismiss} accessibilityLabel="Close" />
      </Animated.View>
      <Animated.View style={[styles.sheet, { paddingBottom: SPACING.lg + insets.bottom }, slide]}>
        <View style={styles.handle} />

        {isMine ? (
          <Pressable style={styles.row} onPress={askDelete} accessibilityRole="button">
            <Trash2 size={20} color={colors.error} />
            <Text style={[styles.rowText, { color: colors.error }]}>Delete {kind}</Text>
          </Pressable>
        ) : modActions?.length ? (
          <>
            <Text style={styles.title}>Moderator</Text>
            {modActions.map((a) => {
              const Icon = a.icon;
              const color = a.destructive ? colors.error : colors.text;
              return (
                <Pressable
                  key={a.label}
                  style={styles.row}
                  onPress={() => runModAction(a)}
                  accessibilityRole="button"
                >
                  {Icon ? <Icon size={20} color={color} /> : null}
                  <Text style={[styles.rowText, { color }]}>{a.label}</Text>
                </Pressable>
              );
            })}
          </>
        ) : (
          <>
            <View style={styles.titleRow}>
              <Flag size={18} color={colors.ink} />
              <Text style={styles.title}>Report this {kind}</Text>
            </View>
            <Text style={styles.sub}>Why? Your report is anonymous.</Text>
            {REPORT_REASONS.map((r) => (
              <Pressable
                key={r.id}
                style={styles.row}
                onPress={() => pickReason(r.id)}
                accessibilityRole="button"
              >
                <Text style={styles.rowText}>{r.label}</Text>
              </Pressable>
            ))}
          </>
        )}

        <Pressable style={styles.cancel} onPress={dismiss} accessibilityRole="button">
          <Text style={styles.cancelText}>Cancel</Text>
        </Pressable>
      </Animated.View>
    </View>
  );
}

function getStyles(colors) {
  return StyleSheet.create({
    backdrop: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(0,0,0,0.4)' },
    sheet: {
      position: 'absolute',
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: colors.surface,
      borderTopLeftRadius: RADIUS.lg,
      borderTopRightRadius: RADIUS.lg,
      paddingHorizontal: SPACING.lg,
      paddingTop: SPACING.sm,
    },
    handle: {
      alignSelf: 'center',
      width: 36,
      height: 5,
      borderRadius: 3,
      backgroundColor: colors.divider,
      marginBottom: SPACING.md,
    },
    titleRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
    title: { ...FONTS.bold, fontSize: 17, lineHeight: 22, color: colors.ink },
    sub: {
      ...FONTS.body,
      fontSize: 13,
      lineHeight: 18,
      color: colors.textMuted,
      marginTop: 4,
      marginBottom: SPACING.sm,
    },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: SPACING.md,
      paddingVertical: 14,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: colors.divider,
    },
    rowText: { ...FONTS.semibold, fontSize: 16, lineHeight: 21, color: colors.text },
    cancel: {
      marginTop: SPACING.md,
      paddingVertical: 14,
      borderRadius: RADIUS.pill,
      backgroundColor: colors.surfaceMuted,
      alignItems: 'center',
    },
    cancelText: { ...FONTS.semibold, fontSize: 16, lineHeight: 21, color: colors.ink },
  });
}
