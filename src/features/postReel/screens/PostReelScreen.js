import React, { useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Header from '../../../components/Header';
import Button from '../../../components/Button';
import { useTheme } from '../../../hooks/useTheme';
import { useAuth } from '../../../hooks/useAuth';
import KeyboardAwareScrollView from '../../../components/KeyboardAwareScrollView';
import { SPACING, LAYOUT } from '../../../theme';
import { usePostReelForm } from '../hooks/usePostReelForm';
import MediaUploadCard from '../components/MediaUploadCard';
import TaggedTripCard from '../components/TaggedTripCard';
import CaptionInput, { TAG_ROW_HEIGHT } from '../components/CaptionInput';
import LocationInput, { MAX_ROWS, ROW_HEIGHT } from '../components/LocationInput';
import ReelPreviewModal from '../components/ReelPreviewModal';

/**
 * PostReelScreen Component
 *
 * Form for travellers and agencies to post new travel clips. Only video is
 * accepted (no photos), picked from the device library, with an inline
 * Instagram-style preview once selected. From the + button it's a plain
 * tape; opened from a booked trip it's tied to that trip's agency (one tape
 * per trip, earns wallet credit) — see TaggedTripCard. Form state/submission lives in
 * usePostReelForm; each visual section is its own component (see
 * ../components) — this file is just the layout.
 */
/** Tapes come from travellers who went on a trip; agency accounts can't post them. */
export default function PostReelScreen({ navigation, route }) {
  const { user } = useAuth();
  if (user?.role === 'agency') return <AgencyCantPost navigation={navigation} />;
  return <PostReelForm navigation={navigation} route={route} />;
}

function AgencyCantPost({ navigation }) {
  const { colors, typography } = useTheme();
  const styles = getStyles(colors, typography);
  return (
    <View style={styles.container}>
      <Header title="Post a tape" onBack={() => navigation.goBack()} />
      <View style={{ padding: SPACING.xl, gap: SPACING.sm }}>
        <Text style={typography.h3}>Tapes come from your travellers</Text>
        <Text style={[typography.body, { color: colors.textMuted }]}>
          Business partner accounts can’t post tapes. When travellers finish a trip with you and
          post a tape, it shows on your page.
        </Text>
      </View>
    </View>
  );
}

function PostReelForm({ navigation, route }) {
  const { colors, typography } = useTheme();
  const styles = getStyles(colors, typography);
  const insets = useSafeAreaInsets();
  const [previewVisible, setPreviewVisible] = useState(false);
  const form = usePostReelForm(
    navigation,
    route.params?.bookingId,
    route.params?.stay,
    route.params?.serverBooking,
    route.params?.sharedVideo
  );

  // Both boxes show suggestions UNDER themselves. While one is focused, keep
  // that much extra room between it and the keyboard so the suggestions
  // aren't hidden behind it.
  const [focusedField, setFocusedField] = useState(null); // 'caption' | 'location' | null
  const blur = (field) => setFocusedField((f) => (f === field ? null : f));
  const roomBelow =
    focusedField === 'location'
      ? MAX_ROWS * ROW_HEIGHT + SPACING.sm
      : focusedField === 'caption'
        ? TAG_ROW_HEIGHT + SPACING.lg
        : 0;

  return (
    <View style={styles.container}>
      <Header title="Post Travel Tape" onBack={() => navigation.goBack()} />
      <KeyboardAwareScrollView
        style={{ flex: 1 }}
        extraGap={SPACING.md + roomBelow}
        contentContainerStyle={[styles.content, { paddingBottom: SPACING.lg + insets.bottom }]}
      >
        <Text style={typography.h2}>Share Your Journey</Text>
        <Text style={styles.subtitle}>
          {form.linkedBooking
            ? 'Share a tape from your trip. It will appear on the agency’s profile too.'
            : form.linkedStay
              ? 'Share a tape from your stay. It will appear on the stay’s page and the host’s profile too.'
              : 'Post short travel videos and inspire fellow explorers.'}
        </Text>

        {form.linkedBooking ? <TaggedTripCard booking={form.linkedBooking} /> : null}
        {form.linkedStay ? <TaggedTripCard stay={form.linkedStay} /> : null}

        <MediaUploadCard
          media={form.media}
          soundOn={form.soundOn}
          onToggleSound={form.toggleSound}
          // Paused while the full Preview is open, so only one copy plays (and is heard).
          paused={previewVisible}
          onPick={form.handlePickMedia}
          onOpenPreview={() => setPreviewVisible(true)}
        />

        <CaptionInput
          value={form.caption}
          onChangeText={form.setCaption}
          location={form.location}
          onFocus={() => setFocusedField('caption')}
          onBlur={() => blur('caption')}
        />

        <LocationInput
          value={form.location}
          onChangeText={form.setLocation}
          onFocus={() => setFocusedField('location')}
          onBlur={() => blur('location')}
        />

        <Button
          title="Publish Tape"
          loadingTitle={form.loadingLabel}
          onPress={form.handleSubmit}
          loading={form.loading}
          style={{ marginTop: SPACING.sm }}
        />
      </KeyboardAwareScrollView>

      <ReelPreviewModal
        visible={previewVisible}
        onClose={() => setPreviewVisible(false)}
        reel={form.previewReel}
        muted={!form.soundOn}
        onToggleMute={form.toggleSound}
      />
    </View>
  );
}

function getStyles(colors, typography) {
  return StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    content: {
      padding: SPACING.lg,
      width: '100%',
      maxWidth: LAYOUT.contentMaxWidth,
      alignSelf: 'center',
    },
    subtitle: {
      ...typography.body,
      marginTop: SPACING.xs,
      marginBottom: SPACING.lg,
    },
  });
}
