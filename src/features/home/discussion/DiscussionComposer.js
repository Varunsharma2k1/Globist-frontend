import React from 'react';
import { View, Text, TextInput, Pressable, StyleSheet } from 'react-native';
import { ArrowUp } from 'lucide-react-native';
import Avatar from '../../../components/Avatar';
import { useTheme } from '../../../hooks/useTheme';
import { FONTS } from '../../../theme';
import { PAD, T } from '../components/sections/layout';

const MAX = 500;

/**
 * "Why did you pick it?" box at the bottom, with @mention suggestions just
 * above it while typing "@…". Guests tap it to sign in (onNeedAuth).
 * `draft` comes from useMentionDraft.
 */
export default function DiscussionComposer({
  me,
  signedIn,
  sending,
  draft,
  onSend,
  onNeedAuth,
  bottom,
}) {
  const { colors } = useTheme();
  const h = colors.home;
  const ready = draft.text.trim().length > 0 && !sending;

  const send = async () => {
    if (!ready) return;
    const ok = await onSend(draft.text, draft.mentionIds());
    if (ok) draft.clear();
  };

  return (
    <View style={{ backgroundColor: colors.background }}>
      {draft.suggestions.length ? (
        <View style={[styles.suggest, { borderTopColor: colors.divider }]}>
          {draft.suggestions.map((p) => (
            <Pressable
              key={p._id}
              onPress={() => draft.pick(p)}
              style={({ pressed }) => [styles.person, pressed && { backgroundColor: h.quiet }]}
              accessibilityRole="button"
              accessibilityLabel={`Mention ${p.name}`}
            >
              <Avatar uri={p.avatar} size={28} />
              <Text style={[T.tileTitle, { color: colors.text }]}>{p.name}</Text>
              <Text style={[T.tileSub, { color: h.faint }]}>@{p.label}</Text>
            </Pressable>
          ))}
        </View>
      ) : null}
      <View style={[styles.bar, { borderTopColor: colors.divider, paddingBottom: bottom + 10 }]}>
        <Avatar uri={me?.avatar} size={32} />
        <Pressable
          style={styles.flex}
          onPress={signedIn ? undefined : onNeedAuth}
          disabled={signedIn}
        >
          <TextInput
            ref={draft.inputRef}
            value={draft.text}
            onChangeText={draft.setText}
            placeholder={
              signedIn ? 'Why did you pick it? Use @ to mention' : 'Sign in to join the discussion'
            }
            placeholderTextColor={h.faint}
            editable={signedIn}
            pointerEvents={signedIn ? 'auto' : 'none'}
            multiline
            maxLength={MAX}
            style={[
              styles.input,
              { color: colors.text, backgroundColor: h.chipBg, borderColor: h.chipBorder },
            ]}
            accessibilityLabel="Write a comment"
          />
        </Pressable>
        {signedIn ? (
          <Pressable
            onPress={send}
            disabled={!ready}
            hitSlop={8}
            style={[styles.send, { backgroundColor: ready ? colors.accent : h.quiet }]}
            accessibilityRole="button"
            accessibilityLabel="Post comment"
            accessibilityState={{ disabled: !ready }}
          >
            <ArrowUp size={18} color={ready ? colors.black : h.faint} strokeWidth={2.6} />
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  suggest: { borderTopWidth: StyleSheet.hairlineWidth, paddingVertical: 4 },
  person: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: PAD,
    paddingVertical: 8,
    minHeight: 44,
  },
  bar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 10,
    paddingHorizontal: PAD,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  flex: { flex: 1 },
  input: {
    ...FONTS.body,
    fontSize: 15,
    minHeight: 40,
    maxHeight: 120,
    borderRadius: 20,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 10,
  },
  send: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
});
