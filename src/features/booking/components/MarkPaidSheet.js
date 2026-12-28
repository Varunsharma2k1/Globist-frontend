import React, { useEffect, useState } from 'react';
import { View, Text, Pressable, StyleSheet, Alert } from 'react-native';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { ImagePlus, X } from 'lucide-react-native';
import BottomSheet from '../../../components/BottomSheet';
import Button from '../../../components/Button';
import { useTheme } from '../../../hooks/useTheme';
import { markBookingPaid } from '../../../api/trips';
import { markStayPaid } from '../../../api/stays';
import { uploadPaymentProof } from '../../../api/media';
import { SPACING, FONTS, RADIUS } from '../../../theme';

/**
 * "I've paid": the traveller says they paid the agency on WhatsApp. A
 * screenshot is optional (it goes to a private bucket; only they and that
 * agency can open it). The server confirms the booking and tells the agency,
 * who can object if it isn't true.
 *
 * @param {{ bookingId, agencyName, code }|null} target  null = closed
 * @param {(booking) => void} onPaid
 */
export default function MarkPaidSheet({ target, onClose, onPaid }) {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const [photo, setPhoto] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (target) {
      setPhoto(null);
      setError(null);
    }
  }, [target]);

  const pick = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Photos', 'Allow photo access to add the payment screenshot.');
      return;
    }
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.8 });
    if (!res.canceled && res.assets?.[0]) setPhoto(res.assets[0]);
  };

  const confirm = async () => {
    if (!target || busy) return;
    setBusy(true);
    setError(null);
    try {
      const key = photo ? await uploadPaymentProof(photo) : undefined;
      const booking =
        target.kind === 'stay'
          ? await markStayPaid(target.bookingId, key)
          : await markBookingPaid(target.bookingId, key);
      onPaid?.(booking);
      onClose();
    } catch (e) {
      setError(e?.response?.data?.message || e?.message || 'Could not save. Try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <BottomSheet visible={Boolean(target)} onClose={busy ? () => {} : onClose} dragBody>
      <View style={styles.body}>
        <Text style={styles.title}>Paid {target?.agencyName || 'the agency'}?</Text>
        <Text style={styles.text}>
          Only tap this once you&apos;ve paid them directly (UPI, bank or cash).{' '}
          {target?.code ? `Your booking ${target.code} ` : 'Your booking '}is then confirmed and the
          agency is told.
        </Text>

        {photo ? (
          <View style={styles.preview}>
            <Image source={{ uri: photo.uri }} style={styles.previewImg} contentFit="cover" />
            <Pressable
              onPress={() => setPhoto(null)}
              style={styles.remove}
              hitSlop={SPACING.sm}
              accessibilityRole="button"
              accessibilityLabel="Remove screenshot"
            >
              <X size={14} color="#fff" />
            </Pressable>
          </View>
        ) : (
          <Pressable
            onPress={pick}
            style={styles.add}
            accessibilityRole="button"
            accessibilityLabel="Add payment screenshot (optional)"
          >
            <ImagePlus size={18} color={colors.ink} />
            <Text style={styles.addText}>Add payment screenshot (optional)</Text>
          </Pressable>
        )}
        <Text style={styles.hint}>Private: only you and the agency can see it.</Text>

        {error ? <Text style={styles.error}>{error}</Text> : null}
        <Button title="Yes, I've paid" onPress={confirm} loading={busy} style={styles.btn} />
        <Button title="Not yet" variant="outline" onPress={busy ? undefined : onClose} />
      </View>
    </BottomSheet>
  );
}

function getStyles(colors) {
  return StyleSheet.create({
    body: { padding: SPACING.lg, gap: SPACING.sm },
    title: { ...FONTS.heading, fontSize: 18, lineHeight: 23, color: colors.ink },
    text: { ...FONTS.body, fontSize: 14, lineHeight: 20, color: colors.textMuted },
    add: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: SPACING.sm,
      borderWidth: 1,
      borderStyle: 'dashed',
      borderColor: colors.divider,
      borderRadius: RADIUS.md,
      padding: SPACING.md,
      marginTop: SPACING.sm,
    },
    addText: { ...FONTS.semibold, fontSize: 14, color: colors.ink },
    preview: { marginTop: SPACING.sm, alignSelf: 'flex-start' },
    previewImg: { width: 96, height: 160, borderRadius: RADIUS.md },
    remove: {
      position: 'absolute',
      top: 6,
      right: 6,
      width: 24,
      height: 24,
      borderRadius: 12,
      backgroundColor: 'rgba(0,0,0,0.6)',
      alignItems: 'center',
      justifyContent: 'center',
    },
    hint: { ...FONTS.body, fontSize: 12, color: colors.textMuted },
    error: { ...FONTS.semibold, fontSize: 13, color: colors.error },
    btn: { marginTop: SPACING.sm },
  });
}
