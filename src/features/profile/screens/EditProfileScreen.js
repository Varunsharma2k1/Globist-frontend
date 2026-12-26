import React, { useState } from 'react';
import { View, Text, Alert, ActivityIndicator, StyleSheet } from 'react-native';
import { Check, X } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Header from '../../../components/Header';
import Input from '../../../components/Input';
import Button from '../../../components/Button';
import KeyboardAwareScrollView from '../../../components/KeyboardAwareScrollView';
import { updateProfile } from '../../../api/auth';
import { useAuth } from '../../../hooks/useAuth';
import { useTheme } from '../../../hooks/useTheme';
import { SPACING, LAYOUT, FONTS } from '../../../theme';
import BioEditor from '../components/BioEditor';
import UsernameSuggestions from '../components/UsernameSuggestions';
import { useUsernameCheck } from '../hooks/useUsernameCheck';

/** Name, username, bio and home city — saved to MongoDB (PUT /users/profile). Only the name is required. */
export default function EditProfileScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const { user, updateUser } = useAuth();
  const [name, setName] = useState(user?.name || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [location, setLocation] = useState(user?.location || '');
  const [username, setUsername] = useState(user?.username || '');
  const [saving, setSaving] = useState(false);
  // Live "is it free?" check while you type, like Instagram.
  const check = useUsernameCheck(username, user?.username);

  const save = async () => {
    if (!name.trim()) {
      Alert.alert('Name required', 'Please enter your name.');
      return;
    }
    if (check.status === 'bad') {
      Alert.alert('Pick another username', check.message);
      return;
    }
    if (check.status === 'checking') return; // a moment: the answer is on its way
    setSaving(true);
    try {
      const updated = await updateProfile({
        name: name.trim(),
        bio, // exactly as typed: spaces, line breaks and formatting marks stay
        location: location.trim(),
        username: username.trim(),
      });
      const { wishlist, ...rest } = updated;
      await updateUser(rest);
      navigation.goBack();
    } catch (error) {
      Alert.alert(
        "Couldn't save",
        error.response?.data?.message || 'Check your connection and try again.'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.container}>
      <Header title="Edit profile" onBack={() => navigation.goBack()} />
      <KeyboardAwareScrollView
        style={{ flex: 1 }}
        contentContainerStyle={[styles.content, { paddingBottom: SPACING.lg + insets.bottom }]}
      >
        <Input
          label="Name"
          value={name}
          onChangeText={setName}
          placeholder="Your name"
          maxLength={80}
        />
        <Input
          label="Username"
          value={username}
          onChangeText={(t) => setUsername(t.replace(/[^A-Za-z0-9._]/g, '').toLowerCase())}
          placeholder="e.g. riya.travels"
          autoCapitalize="none"
          autoCorrect={false}
          maxLength={30}
          rightIcon={
            check.status === 'checking' ? (
              <ActivityIndicator size="small" color={colors.textMuted} />
            ) : check.status === 'ok' ? (
              <Check size={18} color={colors.success} strokeWidth={2.6} />
            ) : check.status === 'bad' ? (
              <X size={18} color={colors.error} strokeWidth={2.6} />
            ) : null
          }
        />
        <Text style={[styles.hint, check.status === 'bad' && { color: colors.error }]}>
          {check.status === 'bad'
            ? check.message
            : username
              ? `triptape.app/@${username}`
              : '3–30 letters, numbers, "." or "_"'}
        </Text>
        {check.status === 'bad' ? (
          <UsernameSuggestions suggestions={check.suggestions} onPick={setUsername} />
        ) : null}
        <BioEditor value={bio} onChange={setBio} />
        <Input
          label={
            <>
              Home city <Text style={styles.optional}>(optional)</Text>
            </>
          }
          value={location}
          onChangeText={setLocation}
          placeholder="e.g. Pune, Maharashtra"
          maxLength={80}
        />
        <Button title="Save" loading={saving} onPress={save} style={{ marginTop: SPACING.md }} />
      </KeyboardAwareScrollView>
    </View>
  );
}

function getStyles(colors) {
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    content: {
      padding: SPACING.lg,
      width: '100%',
      maxWidth: LAYOUT.contentMaxWidth,
      alignSelf: 'center',
    },
    photoWrap: { alignItems: 'center', marginBottom: SPACING.lg },
    photo: {
      width: 96,
      height: 96,
      borderRadius: 48,
      backgroundColor: colors.surfaceMuted,
      alignItems: 'center',
      justifyContent: 'center',
      overflow: 'hidden',
    },
    photoInitial: { ...FONTS.heading, fontSize: 28, lineHeight: 34, color: colors.ink },
    photoBusy: {
      ...StyleSheet.absoluteFill,
      backgroundColor: 'rgba(0,0,0,0.35)',
      alignItems: 'center',
      justifyContent: 'center',
    },
    photoLink: {
      ...FONTS.heading,
      fontSize: 14,
      lineHeight: 19,
      color: colors.ink,
      marginTop: SPACING.sm,
    },
    // Same light grey as "(optional)" next to Bio (see BioEditor).
    optional: { ...FONTS.body, color: colors.textMuted },
    hint: {
      ...FONTS.body,
      fontSize: 12,
      lineHeight: 16,
      color: colors.textMuted,
      marginTop: -SPACING.sm,
      marginBottom: SPACING.sm,
    },
  });
}
