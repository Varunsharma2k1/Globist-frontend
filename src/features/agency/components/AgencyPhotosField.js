import React, { useState } from 'react';
import { View, Text, Pressable, ActivityIndicator, Alert, StyleSheet } from 'react-native';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { Camera, ImagePlus } from 'lucide-react-native';
import { useTheme } from '../../../hooks/useTheme';
import { useAuth } from '../../../hooks/useAuth';
import { useAvatarPicker } from '../../profile/hooks/useAvatarPicker';
import { uploadTripPhoto } from '../../../api/media';
import { absoluteMediaUrl } from '../../../utils/mediaUrl';
import { FONTS, SPACING } from '../../../theme';

/**
 * Business profile photos. The profile photo is the account photo (saved
 * at once, shown everywhere in the app: operator lists, chats, tapes). The
 * background photo goes on the agency's pages and is saved with the form.
 */
export default function AgencyPhotosField({ coverUrl, onCoverChange, name }) {
  const { colors } = useTheme();
  const { user } = useAuth();
  const avatar = useAvatarPicker();
  const [coverBusy, setCoverBusy] = useState(false);

  const pickCover = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Photos access needed', 'Allow access to your photos to add a background.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [16, 9],
      quality: 0.7,
    });
    if (result.canceled || !result.assets?.length) return;
    setCoverBusy(true);
    try {
      onCoverChange(await uploadTripPhoto(result.assets[0]));
    } catch (e) {
      Alert.alert("Couldn't upload photo", e.response?.data?.message || e.message || 'Try again.');
    } finally {
      setCoverBusy(false);
    }
  };

  const photo = user?.avatar ? absoluteMediaUrl(user.avatar) : null;
  const cover = coverUrl ? absoluteMediaUrl(coverUrl) : null;

  return (
    <View style={styles.wrap}>
      <Text style={[styles.label, { color: colors.text }]}>Photos</Text>
      <Pressable
        onPress={coverBusy ? undefined : pickCover}
        style={[styles.cover, { backgroundColor: colors.surfaceMuted }]}
        accessibilityRole="button"
        accessibilityLabel={cover ? 'Change background photo' : 'Add background photo'}
      >
        {cover ? (
          <Image source={{ uri: cover }} style={StyleSheet.absoluteFill} contentFit="cover" />
        ) : (
          <View style={styles.empty}>
            <ImagePlus size={22} color={colors.textMuted} />
            <Text style={[styles.hint, { color: colors.textMuted }]}>Add background photo</Text>
          </View>
        )}
        {coverBusy ? (
          <View style={styles.busy}>
            <ActivityIndicator color="#FFFFFF" />
          </View>
        ) : cover ? (
          <View style={[styles.pill, { backgroundColor: 'rgba(0,0,0,0.55)' }]}>
            <Text style={styles.pillText}>Change</Text>
          </View>
        ) : null}
      </Pressable>

      <View style={styles.row}>
        <Pressable
          onPress={avatar.open}
          style={[styles.avatar, { backgroundColor: colors.surfaceMuted }]}
          accessibilityRole="button"
          accessibilityLabel="Change profile photo"
        >
          {photo ? (
            <Image source={{ uri: photo }} style={StyleSheet.absoluteFill} contentFit="cover" />
          ) : (
            <Text style={[styles.initial, { color: colors.ink }]}>
              {(name || user?.name || '?')[0].toUpperCase()}
            </Text>
          )}
          {avatar.uploading ? (
            <View style={styles.busy}>
              <ActivityIndicator color="#FFFFFF" />
            </View>
          ) : (
            <View style={[styles.cam, { backgroundColor: colors.ink }]}>
              <Camera size={11} color={colors.inkContrast} strokeWidth={2.4} />
            </View>
          )}
        </Pressable>
        <View style={styles.rowText}>
          <Text style={[styles.title, { color: colors.text }]}>Profile photo</Text>
          <Text style={[styles.hint, { color: colors.textMuted }]}>
            Your logo or photo. Shown across TripTape and saved right away.
          </Text>
        </View>
      </View>
      <Text style={[styles.hint, { color: colors.textMuted }]}>
        The background photo is saved when you tap Save changes.
      </Text>
    </View>
  );
}

const AV = 64;
const styles = StyleSheet.create({
  wrap: { marginBottom: SPACING.lg },
  label: { ...FONTS.semibold, fontSize: 14, marginBottom: SPACING.sm },
  cover: { height: 150, borderRadius: 20, overflow: 'hidden' },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 6 },
  busy: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pill: {
    position: 'absolute',
    right: 10,
    bottom: 10,
    paddingHorizontal: 12,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
  },
  pillText: { ...FONTS.semibold, fontSize: 12, color: '#FFFFFF' },
  row: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md, marginTop: SPACING.md },
  avatar: {
    width: AV,
    height: AV,
    borderRadius: AV / 2,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  initial: { ...FONTS.display, fontSize: 24, lineHeight: 30 },
  cam: {
    position: 'absolute',
    right: 4,
    bottom: 4,
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowText: { flex: 1, gap: 2 },
  title: { ...FONTS.semibold, fontSize: 15 },
  hint: { ...FONTS.body, fontSize: 12, lineHeight: 16, marginTop: 4 },
});
