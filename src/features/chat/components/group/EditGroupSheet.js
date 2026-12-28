import React, { useEffect, useState } from 'react';
import { View, Text, TextInput, Pressable, ActivityIndicator, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import BottomSheet from '../../../../components/BottomSheet';
import { useTheme } from '../../../../hooks/useTheme';
import { FONTS, SPACING, RADIUS } from '../../../../theme';
import { WRITING_INPUT } from '../../../../components/writingInput';

const NAME_MAX = 60;
const DESC_MAX = 300;

/** Change the group's name and description. */
export default function EditGroupSheet({ visible, title, description, onSave, onClose }) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [name, setName] = useState(title || '');
  const [desc, setDesc] = useState(description || '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!visible) return;
    setName(title || '');
    setDesc(description || '');
    setError(null);
  }, [visible, title, description]);

  const changed = name.trim() !== (title || '') || desc.trim() !== (description || '');
  const save = async () => {
    if (!name.trim()) {
      setError('Give the group a name');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await onSave({ title: name.trim(), description: desc.trim() });
    } catch (e) {
      setError(e?.response?.data?.message || 'Couldn’t save. Try again.');
    } finally {
      setBusy(false);
    }
  };

  const input = [styles.input, { backgroundColor: colors.surfaceMuted, color: colors.text }];
  return (
    <BottomSheet visible={visible} onClose={busy ? () => {} : onClose} avoidKeyboard>
      <View style={[styles.wrap, { paddingBottom: insets.bottom + SPACING.md }]}>
        <Text style={[styles.title, { color: colors.heading }]}>Group info</Text>
        <Text style={[styles.label, { color: colors.textMuted }]}>Name</Text>
        <TextInput
          {...WRITING_INPUT}
          value={name}
          onChangeText={setName}
          maxLength={NAME_MAX}
          placeholder="Group name"
          placeholderTextColor={colors.textMuted}
          style={input}
        />
        <Text style={[styles.label, { color: colors.textMuted }]}>Description</Text>
        <TextInput
          {...WRITING_INPUT}
          value={desc}
          onChangeText={setDesc}
          maxLength={DESC_MAX}
          multiline
          placeholder="Add a group description (dates, budget, plan…)"
          placeholderTextColor={colors.textMuted}
          style={[input, styles.multi]}
        />
        <Text style={[styles.count, { color: colors.textMuted }]}>
          {desc.length}/{DESC_MAX}
        </Text>
        {error ? <Text style={[styles.error, { color: colors.error }]}>{error}</Text> : null}
        <Pressable
          onPress={save}
          disabled={busy || !changed}
          accessibilityRole="button"
          style={[
            styles.save,
            { backgroundColor: colors.ink, opacity: busy || !changed ? 0.5 : 1 },
          ]}
        >
          {busy ? (
            <ActivityIndicator color={colors.inkContrast} />
          ) : (
            <Text style={[styles.saveText, { color: colors.inkContrast }]}>Save</Text>
          )}
        </Pressable>
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingHorizontal: SPACING.lg, paddingTop: SPACING.xs },
  title: { ...FONTS.heading, fontSize: 18 },
  label: { ...FONTS.semibold, fontSize: 13, marginTop: SPACING.md, marginBottom: 6 },
  input: {
    ...FONTS.body,
    fontSize: 15,
    borderRadius: RADIUS.sm + 4,
    paddingHorizontal: SPACING.md,
    paddingVertical: 12,
  },
  multi: { minHeight: 90, textAlignVertical: 'top' },
  count: { ...FONTS.body, fontSize: 12, textAlign: 'right', marginTop: 4 },
  error: { ...FONTS.body, fontSize: 13, marginTop: SPACING.sm },
  save: {
    height: 48,
    borderRadius: RADIUS.pill,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: SPACING.md,
  },
  saveText: { ...FONTS.semibold, fontSize: 15 },
});
