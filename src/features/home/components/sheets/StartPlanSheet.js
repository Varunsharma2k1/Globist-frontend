import React, { useEffect, useRef, useState } from 'react';
import {
  Modal,
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../../../hooks/useTheme';
import { FONTS, RADIUS, SPACING } from '../../../../theme';
import { WRITING_INPUT } from '../../../../components/writingInput';

const MAX = 60;

/** Name a new group plan. `onCreate(title)` resolves when it's made (or throws). */
export default function StartPlanSheet({ visible, onClose, onCreate }) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [title, setTitle] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const key = useRef(null);

  useEffect(() => {
    if (visible) {
      setTitle('');
      setError('');
      key.current = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`; // one plan per sheet
    }
  }, [visible]);

  const clean = title.trim();
  const submit = async () => {
    if (!clean || busy) return;
    setBusy(true);
    setError('');
    try {
      await onCreate(clean, key.current);
    } catch (e) {
      setError(e?.response?.data?.message || 'Couldn’t create the plan. Try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Close" />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View
          style={[
            styles.sheet,
            { backgroundColor: colors.surface, paddingBottom: insets.bottom + SPACING.md },
          ]}
        >
          <View style={[styles.grabber, { backgroundColor: colors.divider }]} />
          <Text style={[styles.title, { color: colors.heading }]}>Start a plan</Text>
          <Text style={[styles.body, { color: colors.textMuted }]}>
            Give it a name. You can invite friends, shortlist trips and vote next.
          </Text>
          <TextInput
            {...WRITING_INPUT} // keyboard autocorrect (Gboard too)
            value={title}
            onChangeText={(t) => setTitle(t.slice(0, MAX))}
            placeholder="Goa with the gang"
            placeholderTextColor={colors.textMuted}
            autoFocus
            returnKeyType="done"
            onSubmitEditing={submit}
            maxLength={MAX}
            style={[styles.input, { color: colors.text, backgroundColor: colors.surfaceMuted }]}
            accessibilityLabel="Plan name"
          />
          {error ? <Text style={[styles.error, { color: colors.error }]}>{error}</Text> : null}
          <Pressable
            onPress={submit}
            disabled={!clean || busy}
            style={[styles.cta, { backgroundColor: colors.ink, opacity: !clean ? 0.4 : 1 }]}
            accessibilityRole="button"
          >
            {busy ? (
              <ActivityIndicator color={colors.inkContrast} />
            ) : (
              <Text style={[styles.ctaText, { color: colors.inkContrast }]}>Create plan</Text>
            )}
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.35)' },
  sheet: {
    borderTopLeftRadius: RADIUS.lg,
    borderTopRightRadius: RADIUS.lg,
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.sm,
  },
  grabber: { alignSelf: 'center', width: 38, height: 5, borderRadius: 3, marginBottom: SPACING.md },
  title: { ...FONTS.heavy, fontSize: 22, lineHeight: 28 },
  body: { ...FONTS.body, fontSize: 14, lineHeight: 20, marginTop: 4 },
  input: {
    ...FONTS.semibold,
    fontSize: 16,
    height: 50,
    borderRadius: 14,
    paddingHorizontal: 14,
    marginTop: SPACING.md,
  },
  error: { ...FONTS.semibold, fontSize: 13, marginTop: 8 },
  cta: {
    height: 50,
    borderRadius: 25,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: SPACING.md,
  },
  ctaText: { ...FONTS.heavy, fontSize: 16 },
});
