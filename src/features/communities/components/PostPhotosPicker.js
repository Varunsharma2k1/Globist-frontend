import React from 'react';
import { View, Text, Pressable, ActivityIndicator, Alert, StyleSheet } from 'react-native';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { ImagePlus, X, RotateCw } from 'lucide-react-native';
import { uploadPostPhoto } from '../../../api/media';
import { useTheme } from '../../../hooks/useTheme';
import { SPACING, RADIUS, FONTS } from '../../../theme';

export const MAX_POST_PHOTOS = 4; // same as the server (communities.photos.js)
const SIZE = 76;

/**
 * Up to 4 photos for a new post, inside PostComposerModal.
 *
 * Each photo starts uploading as soon as it is picked (straight to storage,
 * see api/media), so pressing "Post" doesn't wait for big uploads. Each one
 * is { id, uri, url, status }:
 *   uri    the picked file on the phone (shown while it uploads)
 *   url    its public URL once uploaded (what the post sends)
 *   status 'uploading' | 'done' | 'failed' (tap a failed one to try again)
 *
 * `photos` / `onChange` work like useState: onChange takes a function of the
 * current list, because several uploads finish at different times.
 */
export const photosReady = (photos) => photos.every((p) => p.status === 'done');
export const photoUrls = (photos) => photos.map((p) => p.url);

let nextId = 0;

export default function PostPhotosPicker({ photos, onChange }) {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const room = MAX_POST_PHOTOS - photos.length;

  const update = (id, patch) =>
    onChange((list) => list.map((p) => (p.id === id ? { ...p, ...patch } : p)));

  const upload = async (item) => {
    update(item.id, { status: 'uploading' });
    try {
      const url = await uploadPostPhoto(item.asset);
      update(item.id, { url, status: 'done' });
    } catch {
      update(item.id, { status: 'failed' });
    }
  };

  const pick = async () => {
    if (room <= 0) return;
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Allow photo access', 'TripTape needs access to your photos to add them.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsMultipleSelection: true,
      selectionLimit: room,
      quality: 0.8,
    });
    if (result.canceled || !result.assets?.length) return;

    const items = result.assets.slice(0, room).map((asset) => ({
      id: `photo-${(nextId += 1)}`,
      asset,
      uri: asset.uri,
      url: null,
      status: 'uploading',
    }));
    onChange((list) => [...list, ...items].slice(0, MAX_POST_PHOTOS));
    items.forEach(upload); // all at once
  };

  const remove = (id) => onChange((list) => list.filter((p) => p.id !== id));

  return (
    <View style={styles.wrap}>
      <View style={styles.row}>
        {photos.map((p, i) => (
          <Pressable
            key={p.id}
            style={styles.tile}
            onPress={() => p.status === 'failed' && upload(p)}
            disabled={p.status !== 'failed'}
            accessibilityLabel={
              p.status === 'failed' ? `Photo ${i + 1} failed, tap to try again` : `Photo ${i + 1}`
            }
          >
            <Image source={{ uri: p.uri }} style={styles.img} contentFit="cover" />
            {p.status !== 'done' ? (
              <View style={styles.veil}>
                {p.status === 'uploading' ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <RotateCw size={20} color="#FFFFFF" />
                )}
              </View>
            ) : null}
            <Pressable
              onPress={() => remove(p.id)}
              hitSlop={8}
              style={styles.remove}
              accessibilityLabel={`Remove photo ${i + 1}`}
            >
              <X size={13} color="#FFFFFF" />
            </Pressable>
          </Pressable>
        ))}
        {room > 0 ? (
          <Pressable
            onPress={pick}
            style={[styles.tile, styles.add]}
            accessibilityRole="button"
            accessibilityLabel="Add photos"
          >
            <ImagePlus size={20} color={colors.ink} />
            <Text style={styles.addText}>{photos.length ? 'More' : 'Photos'}</Text>
          </Pressable>
        ) : null}
      </View>
      {photos.some((p) => p.status === 'failed') ? (
        <Text style={styles.note}>
          A photo didn&apos;t upload. Tap it to try again, or remove it.
        </Text>
      ) : null}
    </View>
  );
}

function getStyles(colors) {
  return StyleSheet.create({
    wrap: { marginTop: SPACING.sm },
    row: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm },
    tile: {
      width: SIZE,
      height: SIZE,
      borderRadius: RADIUS.md,
      overflow: 'hidden',
      backgroundColor: colors.surfaceMuted,
    },
    img: { width: SIZE, height: SIZE },
    veil: {
      ...StyleSheet.absoluteFill,
      backgroundColor: 'rgba(0,0,0,0.45)',
      alignItems: 'center',
      justifyContent: 'center',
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
    add: {
      alignItems: 'center',
      justifyContent: 'center',
      gap: 4,
      borderWidth: 1,
      borderStyle: 'dashed',
      borderColor: colors.divider,
      backgroundColor: 'transparent',
    },
    addText: { ...FONTS.semibold, fontSize: 12, lineHeight: 16, color: colors.ink },
    note: {
      ...FONTS.body,
      fontSize: 12,
      lineHeight: 16,
      color: colors.textMuted,
      marginTop: SPACING.xs,
    },
  });
}
