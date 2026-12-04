import { useCallback } from 'react';
import { useNavigation } from '@react-navigation/native';
import { useAuth } from './useAuth';

/**
 * Opens a person's profile from anywhere (tapes, comments, notifications,
 * chat, reviews, follower lists). Tapping yourself goes to your own Profile
 * tab; anyone else gets their public profile (name, followers, following,
 * tapes and a Follow button).
 * @returns {(person: { _id: string, name?: string }) => void}
 */
export function useOpenProfile() {
  const navigation = useNavigation();
  const { user } = useAuth();
  const meId = user && !user.isGuest ? String(user._id || '') : '';

  return useCallback(
    (person) => {
      if (!person) return;
      if (meId && String(person._id) === meId) {
        navigation.navigate('MainTabs', { screen: 'ProfileTab' });
      } else {
        navigation.push('CreatorProfile', { creator: person });
      }
    },
    [navigation, meId]
  );
}

export default useOpenProfile;
