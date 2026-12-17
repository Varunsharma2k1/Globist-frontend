import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  Modal,
  Pressable,
  KeyboardAvoidingView,
  Alert,
  StyleSheet,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Button from '../../../components/Button';
import StarInput from './StarInput';
import { rateBooking } from '../../../api/reviews';
import { useTheme } from '../../../hooks/useTheme';
import { SPACING, RADIUS, FONTS } from '../../../theme';
import { WRITING_INPUT } from '../../../components/writingInput';

const LABELS = ['', 'Poor', 'Okay', 'Good', 'Great', 'Amazing'];

/**
 * Bottom sheet: rate a finished trip (stars + an optional note).
 * `target` = { bookingId (server id), agencyName, tripName, stars?, text?, intro? } or null to hide.
 * `required`: can't be dismissed until stars are given (asked after a tape
 * is posted, so every tagged trip gets rated). The comment is always optional.
 */
export default function RateTripSheet({ target, onClose, onSaved, required = false }) {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const insets = useSafeAreaInsets();
  const [stars, setStars] = useState(0);
  const [text, setText] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (target) {
      setStars(target.stars || 0);
      setText(target.text || '');
    }
  }, [target]);

  const submit = async () => {
    if (!stars) return Alert.alert('Pick a rating', 'Tap the stars to rate your trip.');
    setSaving(true);
    try {
      await rateBooking(target.bookingId, { stars, text: text.trim() });
      onSaved?.({ bookingId: target.bookingId, stars, text: text.trim() });
      onClose();
    } catch (e) {
      Alert.alert(
        'Could not save',
        e?.response?.data?.message || 'Check your connection and try again.'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      visible={Boolean(target)}
      transparent
      animationType="slide"
      // Required: Android back and tapping outside don't close it.
      onRequestClose={required ? () => {} : onClose}
    >
      <Pressable
        style={styles.backdrop}
        onPress={required ? undefined : onClose}
        accessibilityLabel={required ? undefined : 'Close'}
      />
      <KeyboardAvoidingView behavior="padding">
        <View style={[styles.sheet, { paddingBottom: SPACING.lg + insets.bottom }]}>
          {required ? null : <View style={styles.grabber} />}
          {target?.intro ? <Text style={styles.intro}>{target.intro}</Text> : null}
          <Text style={styles.title}>How was your trip?</Text>
          <Text style={styles.sub} numberOfLines={2}>
            {target?.tripName ? `${target.tripName} with ` : 'With '}
            {target?.agencyName || 'the agency'}
          </Text>
          <View style={styles.stars}>
            <StarInput value={stars} onChange={setStars} size={36} gap={12} />
            <Text style={styles.label}>{LABELS[stars] || 'Tap to rate'}</Text>
          </View>
          <TextInput
            {...WRITING_INPUT} // keyboard autocorrect (Gboard too)
            style={styles.input}
            value={text}
            onChangeText={setText}
            placeholder="Tell other travellers about the guides, stays, food, safety… (optional)"
            placeholderTextColor={colors.textMuted}
            multiline
            maxLength={1000}
          />
          <Button
            title={target?.stars ? 'Update rating' : 'Submit rating'}
            loading={saving}
            onPress={submit}
          />
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

function getStyles(colors) {
  return StyleSheet.create({
    backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.35)' },
    sheet: {
      backgroundColor: colors.surface,
      borderTopLeftRadius: RADIUS.lg,
      borderTopRightRadius: RADIUS.lg,
      padding: SPACING.lg,
    },
    grabber: {
      alignSelf: 'center',
      width: 36,
      height: 5,
      borderRadius: 3,
      backgroundColor: colors.divider,
      marginBottom: SPACING.md,
    },
    title: { ...FONTS.display, fontSize: 20, color: colors.text },
    intro: {
      ...FONTS.semibold,
      fontSize: 13,
      color: colors.success,
      marginBottom: SPACING.sm,
    },
    sub: { ...FONTS.body, fontSize: 14, color: colors.textMuted, marginTop: 2 },
    stars: { alignItems: 'center', marginVertical: SPACING.lg, gap: SPACING.sm },
    label: { ...FONTS.semibold, fontSize: 14, color: colors.text },
    input: {
      ...FONTS.body,
      fontSize: 15,
      color: colors.text,
      backgroundColor: colors.surfaceMuted,
      borderRadius: RADIUS.md,
      padding: SPACING.md,
      minHeight: 96,
      textAlignVertical: 'top',
      marginBottom: SPACING.md,
    },
  });
}
