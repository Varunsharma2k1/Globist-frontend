import React, { useState } from 'react';
import {
  Modal,
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
} from 'react-native';
import { X } from 'lucide-react-native';
import Button from '../../../components/Button';
import JoinTripFields, { EMPTY_JOIN, joinIsComplete } from './JoinTripFields';
import ReportProofPicker from './ReportProofPicker';
import PostPhotosPicker, { photosReady, photoUrls } from './PostPhotosPicker';
import { useTheme } from '../../../hooks/useTheme';
import { NEW_POST_TYPES, getPostType } from '../../../data/communities';
import { SPACING, RADIUS, FONTS } from '../../../theme';
import { WRITING_INPUT } from '../../../components/writingInput';

/**
 * Bottom sheet for writing a new post. Pick the kind of post first; the form
 * then asks for what that kind needs (the trip: JoinTripFields, ReportProofPicker).
 *
 * onSubmit(draft) should return the saved post, or nothing if it failed:
 * the sheet only closes (and clears) once the post is saved, so a refused
 * post (e.g. a date in the past) keeps what you typed.
 */
export default function PostComposerModal({ visible, community, onClose, onSubmit }) {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const [type, setType] = useState('question');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  // "Join my trip": { tripId, tripName, date } (see JoinTripFields)
  const [join, setJoin] = useState(EMPTY_JOIN);
  // report: { booking: id, label } or { reel: id, label }; label = the trip's
  // name or the tape's place, which becomes the report's title
  const [proof, setProof] = useState(null);
  const [photos, setPhotos] = useState([]); // up to 4, see PostPhotosPicker
  const [sending, setSending] = useState(false);
  const kind = getPostType(type);

  const isJoin = type === 'buddy';
  const isReport = type === 'report';
  // A trip report has no title box: its title is the trip it is about.
  // "Join my trip" may leave it empty: then it is "Join me on <trip>".
  const postTitle = isReport
    ? proof?.label || ''
    : title.trim() || (isJoin && join.tripName ? `Join me on ${join.tripName}` : '');
  const ready =
    postTitle &&
    (!isJoin || joinIsComplete(join)) &&
    (!isReport || (proof && body.trim())) && // a trip report needs the trip and how it went
    photosReady(photos); // wait for photos still uploading

  // Why "Post" is still greyed out, in words (null when nothing is missing).
  let missing = null;
  if (isJoin && !joinIsComplete(join)) missing = 'Tap the trip you’re going on, above';
  else if (isReport && !proof) missing = 'Pick the trip this report is about';
  else if (isReport && !body.trim()) missing = 'Write how the trip went';
  else if (!postTitle) missing = 'Add a title';
  else if (photos.some((p) => p.status === 'failed')) {
    missing = 'A photo didn’t upload: tap it to retry, or remove it';
  }

  const clear = () => {
    setType('question');
    setTitle('');
    setBody('');
    setJoin(EMPTY_JOIN);
    setProof(null);
    setPhotos([]);
  };
  const close = () => {
    clear();
    onClose();
  };

  const submit = async () => {
    if (!ready || sending) return;
    const draft = { type, title: postTitle, body: body.trim() };
    if (isJoin) draft.buddy = { trip: join.tripId, date: join.date };
    if (isReport) draft.proof = { booking: proof.booking, reel: proof.reel };
    if (photos.length) draft.photos = photoUrls(photos);
    setSending(true);
    const saved = await onSubmit(draft);
    setSending(false);
    if (saved) close();
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={close}>
      <KeyboardAvoidingView
        style={styles.root}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <Pressable style={styles.backdrop} onPress={close} />
        <View style={styles.sheet}>
          <View style={styles.headRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.heading}>New post</Text>
              <Text style={styles.sub}>in c/{community.handle}</Text>
            </View>
            <Pressable onPress={close} hitSlop={10} accessibilityLabel="Close">
              <X size={22} color={colors.ink} />
            </Pressable>
          </View>

          <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
            {/* 1. What kind of post */}
            <View style={styles.typeRow}>
              {NEW_POST_TYPES.map((t) => {
                const active = t.id === type;
                return (
                  <Pressable
                    key={t.id}
                    onPress={() => setType(t.id)}
                    style={[
                      styles.chip,
                      { backgroundColor: active ? colors.ink : colors.surfaceMuted },
                    ]}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        { color: active ? colors.inkContrast : colors.text },
                      ]}
                    >
                      {t.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            <Text style={styles.hint}>{kind.hint}</Text>

            {/* 2. Title (a trip report's title is its trip, picked below) */}
            {isReport ? null : (
              <TextInput
                {...WRITING_INPUT} // keyboard autocorrect (Gboard too)
                style={styles.titleInput}
                value={title}
                onChangeText={setTitle}
                placeholder={
                  isJoin ? 'Say hi (optional), e.g. Looking for 2 riders' : kind.titlePlaceholder
                }
                placeholderTextColor={colors.textMuted}
                maxLength={120}
              />
            )}

            {/* 3. What this kind needs */}
            {isJoin ? (
              <>
                <JoinTripFields slug={community.id} value={join} onChange={setJoin} />
                <TextInput
                  {...WRITING_INPUT}
                  style={styles.bodyInput}
                  value={body}
                  onChangeText={setBody}
                  placeholder="About you (optional): your pace, plans, what you like"
                  placeholderTextColor={colors.textMuted}
                  multiline
                />
              </>
            ) : null}
            {isReport ? (
              <>
                <ReportProofPicker slug={community.id} value={proof} onChange={setProof} />
                {/* How it went: right under the trip it is about. */}
                <Text style={styles.label}>How did the trip go?</Text>
                <TextInput
                  {...WRITING_INPUT}
                  style={[styles.bodyInput, styles.reportInput]}
                  value={body}
                  onChangeText={setBody}
                  placeholder="Route, costs, the stay, what you'd do differently…"
                  placeholderTextColor={colors.textMuted}
                  multiline
                />
              </>
            ) : null}
            {/* A question is just its title (and photos): no details box. */}

            {/* 4. Photos, for every kind */}
            <PostPhotosPicker photos={photos} onChange={setPhotos} />

            <Button
              title={
                sending
                  ? 'Posting…'
                  : photos.some((p) => p.status === 'uploading')
                    ? 'Uploading photos…'
                    : 'Post'
              }
              onPress={submit}
              style={[{ marginTop: SPACING.lg }, (!ready || sending) && { opacity: 0.4 }]}
            />
            {missing && !sending ? <Text style={styles.missing}>{missing}</Text> : null}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

function getStyles(colors) {
  return StyleSheet.create({
    root: { flex: 1, justifyContent: 'flex-end' },
    backdrop: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(0,0,0,0.5)' },
    sheet: {
      maxHeight: '90%',
      backgroundColor: colors.surface,
      borderTopLeftRadius: RADIUS.lg,
      borderTopRightRadius: RADIUS.lg,
      padding: SPACING.lg,
      paddingBottom: SPACING.xl,
    },
    headRow: { flexDirection: 'row', alignItems: 'center', marginBottom: SPACING.md },
    heading: { ...FONTS.heading, fontSize: 18, lineHeight: 23, color: colors.ink },
    sub: { ...FONTS.body, fontSize: 14, lineHeight: 19, color: colors.textMuted, marginTop: 2 },
    typeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm },
    chip: { paddingHorizontal: SPACING.md, paddingVertical: 7, borderRadius: RADIUS.pill },
    chipText: { ...FONTS.semibold, fontSize: 14, lineHeight: 19 },
    hint: {
      ...FONTS.body,
      fontSize: 13,
      lineHeight: 18,
      color: colors.textMuted,
      marginTop: SPACING.sm,
      marginBottom: SPACING.md,
    },
    titleInput: {
      ...FONTS.heading,
      fontSize: 18,
      color: colors.ink,
      backgroundColor: colors.surfaceMuted,
      borderRadius: RADIUS.md,
      paddingHorizontal: SPACING.md,
      paddingVertical: SPACING.md,
    },
    bodyInput: {
      ...FONTS.body,
      fontSize: 14,
      color: colors.text,
      backgroundColor: colors.surfaceMuted,
      borderRadius: RADIUS.md,
      paddingHorizontal: SPACING.md,
      paddingTop: SPACING.md,
      paddingBottom: SPACING.md,
      minHeight: 100,
      textAlignVertical: 'top',
      marginTop: SPACING.sm,
    },
    reportInput: { minHeight: 140 },
    missing: {
      ...FONTS.body,
      fontSize: 13,
      lineHeight: 18,
      color: colors.textMuted,
      textAlign: 'center',
      marginTop: SPACING.sm,
    },
    label: {
      ...FONTS.semibold,
      fontSize: 14,
      lineHeight: 19,
      color: colors.text,
      marginTop: SPACING.md,
    },
  });
}
