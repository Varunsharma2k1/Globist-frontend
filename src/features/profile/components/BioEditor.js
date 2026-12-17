import React, { useEffect, useRef, useState } from 'react';
import { View, Text, TextInput, Pressable, StyleSheet } from 'react-native';
import { Bold, Italic, Link2 } from 'lucide-react-native';
import {
  docFromMarks,
  docToMarks,
  docRuns,
  applyTextChange,
  allHave,
  toggleRange,
  insertLink,
  styleAt,
} from '../../../utils/richDoc';
import { useTheme } from '../../../hooks/useTheme';
import { SPACING, FONTS, RADIUS } from '../../../theme';
import { WRITING_INPUT } from '../../../components/writingInput';

export const BIO_MAX = 160; // characters you see (a link counts as its title, not its address)
const LINK_LABEL_MAX = 30; // a link with no title shows its address, cut to this
const BARE_URL = /((?:https?:\/\/|www\.)[^\s]+)/g;

// "https://www.tr.ee/abc/" → "tr.ee/abc", cut to LINK_LABEL_MAX.
const shortUrl = (url) => {
  const s = url
    .replace(/^https?:\/\//i, '')
    .replace(/^www\./i, '')
    .replace(/\/$/, '');
  return s.length > LINK_LABEL_MAX ? `${s.slice(0, LINK_LABEL_MAX - 1)}…` : s;
};
// "blog.com" → "https://blog.com"; null if it doesn't look like a web address.
const cleanUrl = (raw) => {
  const t = raw.trim();
  if (!t) return null;
  const url = /^https?:\/\//i.test(t) ? t : `https://${t}`;
  return /^https?:\/\/[^\s/]+\.[^\s/]{2,}/i.test(url) && !/\s/.test(url) ? url : null;
};

/**
 * The bio box in Edit profile, like a small word processor: what you type
 * shows as it will look, with no ** marks.
 *
 *  - B / I: with words selected, makes them bold / italic (tap again to
 *    undo). With nothing selected, turns bold / italic on (or off) for what
 *    you type next. Move the cursor or backspace and it follows the letter
 *    to the left of the cursor instead, like Notes.
 *  - Link: asks for the address and an optional title (like Instagram's
 *    "Add link") and puts the title in, in blue. Only the title counts
 *    toward the limit, so long addresses fit.
 *
 * `value` / `onChange` use the saved marks format (see utils/richDoc).
 * Spaces and line breaks are kept exactly as typed.
 */
export default function BioEditor({ value, onChange }) {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const input = useRef(null);
  const [doc, setDoc] = useState(() => docFromMarks(value || ''));
  const docRef = useRef(doc); // the latest doc, for event handlers
  docRef.current = doc;
  const lastEdit = useRef(null); // 'insert' | 'delete': what the last keystroke did
  // The box's text as of the latest keystroke. Updated at once (not on the
  // next render), so fast typing is compared with the real latest text.
  const latestText = useRef(doc.text);
  const [typing, setTyping] = useState({ b: false, i: false }); // style for new text
  // Where the cursor / selection is: a ref (read while typing, always
  // current) and state (so the B / I buttons light up as you move).
  const sel = useRef({ start: 0, end: 0 });
  // The one before it. Android sometimes reports the cursor move BEFORE the
  // text change, so the cursor "before typing" may be this one.
  const prevSel = useRef({ start: 0, end: 0 });
  const [selection, setSelection] = useState(sel.current);
  // Where to put the cursor once the next change to the bio is on screen
  // (after B / I on selected words, or adding a link). Moved ONCE, directly:
  // a `selection` prop would stay pinned and pull the cursor back to that
  // spot on every keystroke.
  const pendingCursor = useRef(null);
  const [linkForm, setLinkForm] = useState(null); // { url, title, start, end } while adding a link

  // Tell the screen whenever the bio changes (in the saved marks format).
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    onChange(docToMarks(doc));
    const at = pendingCursor.current;
    if (at) {
      pendingCursor.current = null;
      // Next frame: the styled text has reached the native box by then.
      requestAnimationFrame(() => {
        input.current?.setSelection(at.start, at.end);
        sel.current = at;
        setSelection(at);
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [doc]);

  const { start, end } = selection;
  const hasSelection = end > start;
  const isOn = (key) => (hasSelection ? allHave(doc, start, end, key) : typing[key]);

  const moveCursor = (at) => {
    pendingCursor.current = at;
    input.current?.focus();
  };

  const toggle = (key) => {
    if (hasSelection) {
      setDoc((d) => toggleRange(d, start, end, key));
      moveCursor({ start, end }); // keep the words selected
    } else {
      setTyping((t) => ({ ...t, [key]: !t[key] }));
      input.current?.focus();
    }
  };

  const openLink = () => {
    setLinkForm({ url: '', title: doc.text.slice(start, end).trim(), start, end, error: null });
  };

  const addLink = () => {
    const url = cleanUrl(linkForm.url);
    if (!url) {
      setLinkForm((f) => ({ ...f, error: 'Enter a web address, like blog.com' }));
      return;
    }
    const label = linkForm.title.trim().slice(0, LINK_LABEL_MAX) || shortUrl(url);
    const room = BIO_MAX - (doc.text.length - (linkForm.end - linkForm.start));
    if (label.length > room) {
      setLinkForm((f) => ({ ...f, error: `No room: ${Math.max(room, 0)} characters left` }));
      return;
    }
    setDoc((d) => {
      const withLink = insertLink(d, linkForm.start, linkForm.end, label, url);
      latestText.current = withLink.text;
      return withLink;
    });
    moveCursor({ start: linkForm.start + label.length, end: linkForm.start + label.length });
    setLinkForm(null);
  };

  // The text, styled. Typed web addresses show blue too (they become links).
  const pieces = docRuns(doc).map((r, k) => {
    const style = [r.b && styles.bold, r.i && styles.italic];
    if (r.link) {
      return (
        <Text key={k} style={[style, styles.link]}>
          {r.text}
        </Text>
      );
    }
    return (
      <Text key={k} style={style}>
        {r.text.split(BARE_URL).map((part, j) =>
          j % 2 ? (
            <Text key={j} style={styles.link}>
              {part}
            </Text>
          ) : (
            part
          )
        )}
      </Text>
    );
  });

  const tool = (key, Icon, label, onPress, active) => (
    <Pressable
      key={key}
      onPress={onPress}
      style={({ pressed }) => [styles.tool, active && styles.toolOn, pressed && styles.toolPressed]}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: Boolean(active) }}
      hitSlop={4}
    >
      <Icon size={17} color={active ? colors.inkContrast : colors.ink} strokeWidth={2.4} />
    </Pressable>
  );

  return (
    <View style={styles.wrap}>
      <View style={styles.labelRow}>
        <Text style={styles.label}>
          Bio <Text style={styles.optional}>(optional)</Text>
        </Text>
        <View style={styles.tools}>
          {tool('b', Bold, 'Bold', () => toggle('b'), isOn('b'))}
          {tool('i', Italic, 'Italic', () => toggle('i'), isOn('i'))}
          {tool('link', Link2, 'Add a link', openLink, Boolean(linkForm))}
        </View>
      </View>

      <TextInput
        {...WRITING_INPUT} // keyboard autocorrect (Gboard too)
        ref={input}
        onChangeText={(next) => {
          const before = latestText.current;
          if (next === before) return; // iOS also reports a "change" when only the cursor moved
          latestText.current = next;
          lastEdit.current = next.length > before.length ? 'insert' : 'delete';
          const cursors = [sel.current, prevSel.current];
          setDoc((d) => applyTextChange(d, next, typing, cursors));
        }}
        onSelectionChange={(e) => {
          const now = e.nativeEvent.selection;
          const was = sel.current;
          const edit = lastEdit.current;
          lastEdit.current = null;
          prevSel.current = was;
          sel.current = now;
          setSelection(now);
          // Bold / italic follow the cursor, like Notes: after a backspace,
          // or when you move the cursor, new typing takes the style of the
          // letter to its left. While you're typing (each letter moves the
          // cursor one step right), the B / I you chose stays on.
          const moved = now.start !== was.start || now.end !== was.end;
          const typedOneStep = was.start === was.end && now.start === was.start + 1;
          if (moved && now.start === now.end && edit !== 'insert' && !typedOneStep) {
            setTyping(styleAt(docRef.current, now.start));
          }
        }}
        placeholder="Bio here"
        placeholderTextColor={colors.textMuted}
        maxLength={BIO_MAX}
        multiline
        textAlignVertical="top"
        style={styles.input}
      >
        {pieces}
      </TextInput>

      <Text style={[styles.count, doc.text.length >= BIO_MAX && { color: colors.error }]}>
        {doc.text.length}/{BIO_MAX}
      </Text>

      {linkForm ? (
        <View style={styles.linkForm}>
          <Text style={styles.linkTitle}>Add link</Text>
          <TextInput
            value={linkForm.url}
            onChangeText={(url) => setLinkForm((f) => ({ ...f, url, error: null }))}
            placeholder="URL"
            placeholderTextColor={colors.textMuted}
            keyboardType="url"
            autoCapitalize="none"
            autoCorrect={false}
            autoFocus
            style={styles.linkInput}
            returnKeyType="next"
          />
          <TextInput
            {...WRITING_INPUT} // keyboard autocorrect (Gboard too)
            value={linkForm.title}
            onChangeText={(title) => setLinkForm((f) => ({ ...f, title, error: null }))}
            placeholder="Title (optional)"
            placeholderTextColor={colors.textMuted}
            maxLength={LINK_LABEL_MAX}
            style={styles.linkInput}
            returnKeyType="done"
            onSubmitEditing={addLink}
          />
          {linkForm.error ? <Text style={styles.linkError}>{linkForm.error}</Text> : null}
          <View style={styles.linkButtons}>
            <Pressable onPress={() => setLinkForm(null)} hitSlop={8}>
              <Text style={styles.linkCancel}>Cancel</Text>
            </Pressable>
            <Pressable onPress={addLink} hitSlop={8}>
              <Text style={styles.linkAdd}>Add link</Text>
            </Pressable>
          </View>
        </View>
      ) : null}
    </View>
  );
}

function getStyles(colors) {
  return StyleSheet.create({
    wrap: { marginBottom: SPACING.md },
    labelRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: SPACING.xs,
    },
    label: { ...FONTS.semibold, fontSize: 14, lineHeight: 19, color: colors.text },
    optional: { ...FONTS.body, color: colors.textMuted },
    tools: { flexDirection: 'row', gap: 6 },
    tool: {
      width: 34,
      height: 30,
      borderRadius: 8,
      backgroundColor: colors.surfaceMuted,
      alignItems: 'center',
      justifyContent: 'center',
    },
    toolOn: { backgroundColor: colors.ink }, // on: filled, like a pressed-in key
    toolPressed: { opacity: 0.6, transform: [{ scale: 0.94 }] },
    input: {
      ...FONTS.body,
      fontSize: 15,
      lineHeight: 21,
      minHeight: 110,
      borderRadius: RADIUS.md,
      paddingHorizontal: SPACING.md,
      paddingTop: SPACING.sm + 2,
      paddingBottom: SPACING.sm + 2,
      backgroundColor: colors.surfaceMuted,
      color: colors.text,
    },
    bold: { fontWeight: '700' },
    italic: { fontStyle: 'italic' },
    link: { color: colors.link, fontWeight: '600' },
    count: {
      ...FONTS.body,
      fontSize: 12,
      lineHeight: 16,
      color: colors.textMuted,
      textAlign: 'right',
      marginTop: 6,
    },
    linkForm: {
      marginTop: SPACING.sm,
      padding: SPACING.md,
      borderRadius: RADIUS.md,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: colors.divider,
      gap: SPACING.sm,
    },
    linkTitle: { ...FONTS.heading, fontSize: 14, lineHeight: 19, color: colors.ink },
    linkInput: {
      ...FONTS.body,
      fontSize: 15,
      height: 42,
      borderRadius: RADIUS.sm,
      paddingHorizontal: SPACING.md,
      backgroundColor: colors.surfaceMuted,
      color: colors.text,
    },
    linkError: { ...FONTS.body, fontSize: 12, lineHeight: 16, color: colors.error },
    linkButtons: {
      flexDirection: 'row',
      justifyContent: 'flex-end',
      gap: SPACING.lg,
      marginTop: 2,
    },
    linkCancel: { ...FONTS.semibold, fontSize: 14, lineHeight: 19, color: colors.textMuted },
    linkAdd: { ...FONTS.heading, fontSize: 14, lineHeight: 19, color: colors.link },
  });
}
