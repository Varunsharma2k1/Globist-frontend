import React, { useState } from 'react';
import { View, Text, TextInput, Pressable, Alert, StyleSheet } from 'react-native';
import { CornerDownRight } from 'lucide-react-native';
import StarInput from './StarInput';
import Button from '../../../components/Button';
import { replyToRating } from '../../../api/reviews';
import { useTheme } from '../../../hooks/useTheme';
import { SPACING, RADIUS, FONTS } from '../../../theme';
import { WRITING_INPUT } from '../../../components/writingInput';

const MAX = 1000;

/** "Dec 2026": when the review was written, without the exact day. */
const monthYear = (iso) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? ''
    : d.toLocaleDateString('en-IN', { month: 'short', year: 'numeric' });
};

/**
 * One traveller rating, with the agency's reply under it. The agency's own
 * account (`isOwner`) can write, edit or remove that reply.
 */
export default function RatingItem({ rating, agencyName, isOwner, onOpenUser }) {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const [reply, setReply] = useState(rating.reply?.text ? rating.reply : null);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const [saving, setSaving] = useState(false);

  const open = () => {
    setDraft(reply?.text || '');
    setEditing(true);
  };

  const save = async (text) => {
    setSaving(true);
    try {
      const res = await replyToRating(rating._id, text.trim());
      setReply(res.reply?.text ? res.reply : null);
      setEditing(false);
    } catch (e) {
      Alert.alert('Could not save', e?.response?.data?.message || 'Check your connection.');
    } finally {
      setSaving(false);
    }
  };

  const remove = () =>
    Alert.alert('Remove your reply?', '', [
      { text: 'Keep', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: () => save('') },
    ]);

  return (
    <View style={styles.item}>
      <View style={styles.head}>
        {/* Tap the reviewer to see their profile and tapes. */}
        <Pressable
          onPress={rating.user?._id && onOpenUser ? () => onOpenUser(rating.user) : undefined}
          disabled={!rating.user?._id || !onOpenUser}
          accessibilityRole="link"
          style={styles.nameWrap}
          hitSlop={6}
        >
          <Text style={styles.name} numberOfLines={1}>
            {rating.user?.name || 'Traveller'}
          </Text>
        </Pressable>
        <Text style={styles.muted}>{monthYear(rating.createdAt)}</Text>
      </View>
      <View style={styles.stars}>
        <StarInput value={rating.stars} size={13} gap={2} />
        {rating.trip?.name ? (
          <Text style={styles.muted} numberOfLines={1}>
            · {rating.trip.name}
          </Text>
        ) : null}
      </View>
      {rating.text ? <Text style={styles.text}>{rating.text}</Text> : null}

      {reply && !editing ? (
        <View style={styles.reply}>
          <View style={styles.replyHead}>
            <CornerDownRight size={14} color={colors.textMuted} />
            <Text style={styles.replyBy} numberOfLines={1}>
              {isOwner ? 'Your reply' : `Reply from ${agencyName || 'the agency'}`}
            </Text>
          </View>
          <Text style={styles.text}>{reply.text}</Text>
          {isOwner ? (
            <View style={styles.links}>
              <Pressable onPress={open} hitSlop={8} accessibilityRole="button">
                <Text style={styles.link}>Edit</Text>
              </Pressable>
              <Pressable onPress={remove} hitSlop={8} accessibilityRole="button">
                <Text style={styles.link}>Remove</Text>
              </Pressable>
            </View>
          ) : null}
        </View>
      ) : null}

      {isOwner && editing ? (
        <View style={styles.reply}>
          <TextInput
            {...WRITING_INPUT} // keyboard autocorrect (Gboard too)
            value={draft}
            onChangeText={setDraft}
            placeholder="Thank them, or answer their feedback…"
            placeholderTextColor={colors.textMuted}
            multiline
            maxLength={MAX}
            autoFocus
            style={styles.input}
          />
          <View style={styles.actions}>
            <Button
              title="Cancel"
              variant="outline"
              onPress={() => setEditing(false)}
              style={styles.action}
            />
            <Button
              title="Post reply"
              loading={saving}
              disabled={!draft.trim()}
              onPress={() => save(draft)}
              style={styles.action}
            />
          </View>
        </View>
      ) : null}

      {isOwner && !reply && !editing ? (
        <Pressable onPress={open} hitSlop={8} accessibilityRole="button" style={styles.replyBtn}>
          <CornerDownRight size={14} color={colors.ink} />
          <Text style={styles.link}>Reply</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

function getStyles(colors) {
  return StyleSheet.create({
    item: {
      paddingVertical: SPACING.md,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: colors.divider,
    },
    head: { flexDirection: 'row', justifyContent: 'space-between', gap: SPACING.sm },
    nameWrap: { flex: 1 },
    name: { ...FONTS.semibold, fontSize: 14, color: colors.text },
    muted: { ...FONTS.body, fontSize: 12, color: colors.textMuted },
    stars: { flexDirection: 'row', alignItems: 'center', gap: SPACING.xs, marginTop: 2 },
    text: {
      ...FONTS.body,
      fontSize: 14,
      lineHeight: 20,
      color: colors.text,
      marginTop: SPACING.xs,
    },
    reply: {
      marginTop: SPACING.sm,
      marginLeft: SPACING.md,
      padding: SPACING.sm + 2,
      borderRadius: RADIUS.md,
      backgroundColor: colors.surfaceMuted,
    },
    replyHead: { flexDirection: 'row', alignItems: 'center', gap: SPACING.xs },
    replyBy: { ...FONTS.semibold, fontSize: 12, color: colors.textMuted, flex: 1 },
    links: { flexDirection: 'row', gap: SPACING.md, marginTop: SPACING.sm },
    link: { ...FONTS.semibold, fontSize: 13, color: colors.ink },
    replyBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: SPACING.xs,
      marginTop: SPACING.sm,
      alignSelf: 'flex-start',
    },
    input: {
      ...FONTS.body,
      fontSize: 14,
      minHeight: 72,
      color: colors.text,
      textAlignVertical: 'top',
    },
    actions: { flexDirection: 'row', gap: SPACING.sm, marginTop: SPACING.sm },
    action: { flex: 1 },
  });
}
