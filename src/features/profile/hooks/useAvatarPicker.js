import { useRef, useState } from 'react';
import { Alert, ActionSheetIOS, Platform } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { uploadAvatar } from '../../../api/media';
import { updateProfile } from '../../../api/auth';
import { useAuth } from '../../../hooks/useAuth';

/**
 * Change / remove the profile photo. Picks a photo (square crop), uploads it
 * to R2 and saves the URL on the profile (MongoDB). `uploading` drives a
 * spinner on the avatar.
 */
export function useAvatarPicker() {
  const { user, updateUser } = useAuth();
  const [uploading, setUploading] = useState(false);
  // The photo library can take a moment to appear: show the spinner from the tap.
  const [isOpening, setOpening] = useState(false);

  const save = async (avatar) => {
    const updated = await updateProfile({ avatar });
    await updateUser({ avatar: updated.avatar || '' });
  };

  // Opens the library straight away. No permission request first: the
  // system photo picker (iOS PHPicker, Android Photo Picker) needs none, and
  // asking every time added a visible delay before the picker appeared.
  const opening = useRef(false);
  const choose = async () => {
    if (opening.current) return; // a double tap opens it once
    opening.current = true;
    setOpening(true);
    let result;
    try {
      // Let the spinner paint before the (slow) native picker starts loading.
      await new Promise((r) => requestAnimationFrame(r));
      result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.5, // keeps the file small even if the app can't resize it
      });
    } catch {
      Alert.alert('Photos access needed', 'Allow access to your photos to set a profile picture.');
      return;
    } finally {
      opening.current = false;
      setOpening(false);
    }
    if (result.canceled || !result.assets?.length) return;
    setUploading(true);
    try {
      const url = await uploadAvatar(result.assets[0]);
      await save(url);
    } catch (error) {
      Alert.alert(
        "Couldn't update photo",
        error.response?.data?.message || error.message || 'Check your connection and try again.'
      );
    } finally {
      setUploading(false);
    }
  };

  const remove = async () => {
    setUploading(true);
    try {
      await save('');
    } catch {
      Alert.alert("Couldn't remove photo", 'Try again.');
    } finally {
      setUploading(false);
    }
  };

  /** Opens the choose / remove menu. */
  const open = () => {
    if (uploading || opening.current) return;
    const hasPhoto = Boolean(user?.avatar);
    if (Platform.OS === 'ios') {
      const options = hasPhoto
        ? ['Choose new photo', 'Remove photo', 'Cancel']
        : ['Choose photo', 'Cancel'];
      ActionSheetIOS.showActionSheetWithOptions(
        {
          options,
          cancelButtonIndex: options.length - 1,
          destructiveButtonIndex: hasPhoto ? 1 : undefined,
        },
        (i) => {
          if (i === 0) choose();
          else if (hasPhoto && i === 1) remove();
        }
      );
      return;
    }
    Alert.alert('Profile photo', undefined, [
      { text: hasPhoto ? 'Choose new photo' : 'Choose photo', onPress: choose },
      ...(hasPhoto ? [{ text: 'Remove photo', style: 'destructive', onPress: remove }] : []),
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  /** Straight to the photo library (the camera badge): no menu first. */
  const pick = () => {
    if (!uploading) choose();
  };

  // `uploading` covers opening the library too, so the avatar spinner shows straight away.
  return { open, pick, uploading: uploading || isOpening, opening: isOpening };
}

export default useAvatarPicker;
