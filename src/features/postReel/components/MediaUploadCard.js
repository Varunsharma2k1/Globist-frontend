import React, { useEffect } from 'react';
import { View, Text, TouchableOpacity, Switch, StyleSheet } from 'react-native';
import { useVideoPlayer, VideoView } from 'expo-video';
import { Upload, Eye, RotateCcw, Volume2, VolumeX } from 'lucide-react-native';
import { useTheme } from '../../../hooks/useTheme';
import { SPACING, RADIUS, FONTS } from '../../../theme';

function VideoPreview({ uri, muted, paused }) {
  const player = useVideoPlayer(uri, (p) => {
    p.loop = true;
    p.muted = muted;
    p.play();
  });
  // Follow the Sound on / off switch and the full Preview opening/closing.
  useEffect(() => {
    player.muted = muted;
  }, [player, muted]);
  useEffect(() => {
    if (paused) player.pause();
    else player.play();
  }, [player, paused]);
  return (
    <VideoView
      style={StyleSheet.absoluteFill}
      player={player}
      contentFit="cover"
      nativeControls={false}
    />
  );
}

/**
 * Tap-to-upload video card. Once a video is picked, shows a live looping
 * preview with actions overlaid:
 * - "Sound on / off" (top): whether the tape is posted with its audio. The
 *   preview plays exactly that way, as does the full Preview and the feed;
 * - "Preview" (opens the full reel-template modal) and "Change" (re-open the
 *   picker) at the bottom.
 * `paused` stops this preview while the full Preview is open.
 *
 * Under the card, a labelled "Post with sound" switch (the same setting) so
 * nobody misses it. The phone's own picker has a mute button too, but that
 * only silences ITS preview: Android/iOS never tell the app it was pressed,
 * and the file still has sound. Only this switch decides.
 */
export default function MediaUploadCard({
  media,
  onPick,
  onOpenPreview,
  soundOn,
  onToggleSound,
  paused,
}) {
  const { colors } = useTheme();
  const styles = getStyles(colors);

  if (media) {
    return (
      <>
        <View style={styles.uploadCard}>
          <VideoPreview uri={media.uri} muted={!soundOn} paused={paused} />
          <TouchableOpacity
            style={[styles.mediaActionBtn, styles.soundBtn]}
            onPress={onToggleSound}
            accessibilityRole="switch"
            accessibilityState={{ checked: soundOn }}
            accessibilityLabel="Post with sound"
          >
            {soundOn ? (
              <Volume2 size={14} color="#FFFFFF" strokeWidth={2} />
            ) : (
              <VolumeX size={14} color="#FFFFFF" strokeWidth={2} />
            )}
            <Text style={styles.mediaActionText}>{soundOn ? 'Sound on' : 'Sound off'}</Text>
          </TouchableOpacity>
          <View style={styles.mediaActionRow}>
            <TouchableOpacity style={styles.mediaActionBtn} onPress={onOpenPreview}>
              <Eye size={14} color="#FFFFFF" strokeWidth={2} />
              <Text style={styles.mediaActionText}>Preview</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.mediaActionBtn} onPress={onPick}>
              <RotateCcw size={14} color="#FFFFFF" strokeWidth={2} />
              <Text style={styles.mediaActionText}>Change</Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.soundRow}>
          <View style={styles.soundRowText}>
            <Text style={styles.soundRowTitle}>Post with sound</Text>
            <Text style={styles.soundRowHint}>
              {soundOn
                ? 'Your tape keeps its original audio.'
                : 'The audio is removed. Muting in your phone’s gallery doesn’t count, only this switch.'}
            </Text>
          </View>
          <Switch
            value={soundOn}
            onValueChange={onToggleSound}
            trackColor={{ true: colors.ink, false: colors.divider }}
            thumbColor={colors.white}
            ios_backgroundColor={colors.divider}
            accessibilityLabel="Post with sound"
          />
        </View>
      </>
    );
  }

  return (
    <TouchableOpacity style={styles.uploadCard} onPress={onPick} activeOpacity={0.85}>
      <View style={styles.uploadEmpty}>
        <Upload size={24} color={colors.textMuted} strokeWidth={1.75} />
        <Text style={styles.uploadEmptyText}>Tap to upload a video</Text>
        <Text style={styles.uploadHint}>Vertical 9:16 works best</Text>
      </View>
    </TouchableOpacity>
  );
}

function getStyles(colors) {
  return StyleSheet.create({
    // Same 9:16 shape as a reel on the phone, so what you see is what gets posted.
    uploadCard: {
      width: '62%',
      maxWidth: 260,
      aspectRatio: 9 / 16,
      alignSelf: 'center',
      borderRadius: RADIUS.md,
      backgroundColor: colors.surfaceMuted,
      overflow: 'hidden',
      marginBottom: SPACING.md,
    },
    uploadEmpty: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      gap: SPACING.xs,
    },
    uploadEmptyText: {
      ...FONTS.body,
      fontSize: 14,
      lineHeight: 19,
      color: colors.textMuted,
    },
    uploadHint: {
      ...FONTS.body,
      fontSize: 12,
      lineHeight: 16,
      color: colors.textMuted,
      opacity: 0.8,
    },
    soundRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: SPACING.md,
      backgroundColor: colors.surfaceMuted,
      borderRadius: RADIUS.md,
      paddingHorizontal: SPACING.md,
      paddingVertical: SPACING.sm + 2,
      marginBottom: SPACING.md,
    },
    soundRowText: {
      flex: 1,
    },
    soundRowTitle: {
      ...FONTS.semibold,
      fontSize: 14,
      lineHeight: 19,
      color: colors.text,
    },
    soundRowHint: {
      ...FONTS.body,
      fontSize: 12,
      lineHeight: 16,
      color: colors.textMuted,
      marginTop: 2,
    },
    soundBtn: {
      position: 'absolute',
      top: SPACING.sm,
      right: SPACING.sm,
    },
    mediaActionRow: {
      position: 'absolute',
      right: SPACING.sm,
      bottom: SPACING.sm,
      flexDirection: 'row',
      gap: SPACING.xs,
    },
    mediaActionBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      backgroundColor: 'rgba(22,19,17,0.75)',
      paddingHorizontal: SPACING.sm + 2,
      paddingVertical: SPACING.xs + 2,
      borderRadius: RADIUS.pill,
    },
    mediaActionText: {
      ...FONTS.semibold,
      fontSize: 12,
      lineHeight: 16,
      color: '#FFFFFF',
    },
  });
}
