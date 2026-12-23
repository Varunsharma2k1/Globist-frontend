import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  Image,
  Pressable,
  ScrollView,
  ActivityIndicator,
  Alert,
  StyleSheet,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { ImagePlus, X } from 'lucide-react-native';
import { uploadTripPhoto } from '../../../../api/media';
import { absoluteMediaUrl } from '../../../../utils/mediaUrl';
import { useTheme } from '../../../../hooks/useTheme';
import { SPACING, RADIUS, FONTS } from '../../../../theme';
import { getFormStyles } from './styles';

export const MAX_PHOTOS = 10;
const SIZE = 96;

/**
 * Up to 10 photos (a trip, a property, or the business profile), shown to
 * travellers as a carousel. The first is the cover; tap another to make it
 * the cover. Each upload goes straight to storage.
 * `hint`: the line under the title (defaults to the cover explanation).
 */
export default function PhotosEditor({ photos, onChange, onBusy, hint }) {
  const { colors } = useTheme();
  const f = getFormStyles(colors);
  const styles = getStyles(colors);
  const [uploading, setUploading] = useState(0);
  const room = MAX_PHOTOS - photos.length - uploading;
  useEffect(() => {
    onBusy?.(uploading > 0);
  }, [uploading, onBusy]);

  const pick = async () => {
    if (room <= 0) return;
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert(
        'Allow photo access',
        'TripTape needs access to your photos to add pictures.'
      );
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsMultipleSelection: true,
      selectionLimit: room,
      quality: 0.8,
    });
    if (result.canceled || !result.assets?.length) return;
    const assets = result.assets.slice(0, room);
    setUploading((n) => n + assets.length);
    let added = [];
    let failed = 0;
    await Promise.all(
      assets.map(async (a) => {
        try {
          added = [...added, await uploadTripPhoto(a)];
        } catch {
          failed += 1;
        }
      })
    );
    onChange((cur) => [...cur, ...added].slice(0, MAX_PHOTOS));
    setUploading((n) => n - assets.length);
    if (failed)
      Alert.alert('Some photos didn’t upload', `${failed} failed. Try adding them again.`);
  };

  const remove = (url) => onChange((cur) => cur.filter((p) => p !== url));
  const makeCover = (url) => onChange((cur) => [url, ...cur.filter((p) => p !== url)]);

  return (
    <View>
      <Text style={f.section}>Photos</Text>
      <Text style={f.hint}>
        {hint || `Up to ${MAX_PHOTOS}. The first is your cover; tap a photo to make it the cover.`}
      </Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.row}
      >
        {photos.map((url, i) => (
          <Pressable
            key={url}
            onPress={() => i && makeCover(url)}
            accessibilityLabel={i ? `Photo ${i + 1}, make cover` : 'Cover photo'}
            style={styles.tile}
          >
            <Image source={{ uri: absoluteMediaUrl(url) }} style={styles.img} />
            {i === 0 ? <Text style={styles.cover}>COVER</Text> : null}
            <Pressable
              onPress={() => remove(url)}
              hitSlop={8}
              accessibilityLabel={`Remove photo ${i + 1}`}
              style={styles.remove}
            >
              <X size={14} color={colors.white} />
            </Pressable>
          </Pressable>
        ))}
        {Array.from({ length: uploading }, (_, i) => (
          <View key={`up-${i}`} style={[styles.tile, styles.pending]}>
            <ActivityIndicator color={colors.ink} />
          </View>
        ))}
        {room > 0 ? (
          <Pressable
            onPress={pick}
            accessibilityRole="button"
            accessibilityLabel="Add photos"
            style={[styles.tile, styles.add]}
          >
            <ImagePlus size={22} color={colors.ink} />
            <Text style={styles.addText}>{photos.length ? 'Add more' : 'Add photos'}</Text>
          </Pressable>
        ) : null}
      </ScrollView>
    </View>
  );
}

function getStyles(colors) {
  return StyleSheet.create({
    row: { gap: SPACING.sm },
    tile: {
      width: SIZE,
      height: SIZE,
      borderRadius: RADIUS.md,
      overflow: 'hidden',
      alignItems: 'center',
      justifyContent: 'center',
    },
    img: { width: SIZE, height: SIZE },
    cover: {
      position: 'absolute',
      left: 4,
      bottom: 4,
      ...FONTS.semibold,
      fontSize: 10,
      color: colors.white,
      backgroundColor: 'rgba(0,0,0,0.6)',
      paddingHorizontal: 6,
      paddingVertical: 2,
      borderRadius: RADIUS.pill,
      overflow: 'hidden',
    },
    remove: {
      position: 'absolute',
      top: 4,
      right: 4,
      width: 22,
      height: 22,
      borderRadius: 11,
      backgroundColor: 'rgba(0,0,0,0.6)',
      alignItems: 'center',
      justifyContent: 'center',
    },
    pending: { backgroundColor: colors.surfaceMuted },
    add: { borderWidth: 1, borderStyle: 'dashed', borderColor: colors.textMuted, gap: 4 },
    addText: { ...FONTS.semibold, fontSize: 12, color: colors.ink },
  });
}
