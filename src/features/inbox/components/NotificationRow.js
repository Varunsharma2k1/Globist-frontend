import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { Image } from 'expo-image';
import { useTheme } from '../../../hooks/useTheme';
import { FONTS } from '../../../theme';
import { Heart } from 'lucide-react-native';
import Avatar from '../../../components/Avatar';

const AVATAR = 52; // face on the left
// Tape thumbnail on the right: portrait (taller than wide), like a reel.
const THUMB_W = 40;
const THUMB_H = 64;
const BADGE = 20; // little type icon on the face's corner (heart, comment…)

/**
 * One Instagram-style notification row:
 *
 *   [face]  **Riya and 3 others** liked your tape. 1d   [tape]
 *
 * - Left: who did it. Two people → two stacked faces. No person (bookings,
 *   milestones) → a round tile with the type's icon instead.
 * - Middle: bold name, the rest of the sentence, then the time, muted.
 * - Right: the tape it's about, when there is one.
 *
 * Taps, like Instagram:
 *  - the face or a NAME → that person's profile (`onPressPerson(person)`)
 *  - anywhere else (the text, the tape, the empty space) → the row's main
 *    action (`onPress`), usually opening the tape.
 */
export default function NotificationRow({
  notification: n,
  onPress,
  onPressAvatar,
  onPressThumb,
  onPressPerson,
}) {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const Icon = n.icon;
  const hasPeople = n.avatars.length > 0;

  // The three tap areas sit SIDE BY SIDE, never one inside another. A
  // button inside a button (the old layout) let the row steal the face's
  // tap on Android, so tapping a face opened the tape instead of the person.
  return (
    <View style={styles.row}>
      {/* ── Left: face(s), or the type icon for system rows ── */}
      <Pressable
        onPress={onPressAvatar ?? onPress}
        disabled={!(onPressAvatar ?? onPress)}
        style={({ pressed }) => [styles.left, pressed && styles.pressed]}
        hitSlop={8}
        accessibilityRole="button"
      >
        {hasPeople ? (
          <>
            {n.avatars.length > 1 ? (
              // Two people: the newest in front, bottom-right; the next behind it.
              <>
                <Face person={n.avatars[1]} size={AVATAR * 0.75} style={styles.backFace} />
                <Face
                  person={n.avatars[0]}
                  size={AVATAR * 0.75}
                  style={[styles.frontFace, { borderColor: colors.background }]}
                />
              </>
            ) : (
              <Face person={n.avatars[0]} size={AVATAR} />
            )}
            {/* Type badge in the corner: red heart for likes, etc. */}
            <View
              style={[styles.badge, { backgroundColor: n.tone, borderColor: colors.background }]}
            >
              <Icon
                size={11}
                color="#FFFFFF"
                strokeWidth={2.75}
                fill={n.icon === Heart ? '#FFFFFF' : 'none'}
              />
            </View>
          </>
        ) : (
          <View style={styles.iconTile}>
            <Icon size={24} color={n.tone} strokeWidth={2} />
          </View>
        )}
      </Pressable>

      {/* ── Middle: the sentence ──
          ONE Text handles every tap in the sentence: React Native sends a
          touch to the innermost piece of text under the finger. So a tap on
          a name runs that name's onPress (→ profile), and a tap anywhere
          else runs the sentence's onPress (→ the tape). No button wraps the
          Text: a wrapping button could take the tap away from the names. */}
      <View style={styles.middle}>
        <Text style={styles.text} numberOfLines={4} onPress={onPress} suppressHighlighting>
          {n.who?.map((part, i) =>
            part.person ? (
              <Text
                key={i}
                style={styles.name}
                onPress={onPressPerson ? () => onPressPerson(part.person) : undefined}
                suppressHighlighting
                accessibilityRole="link"
              >
                {part.text}
              </Text>
            ) : (
              // "24 others" is bold like a name; the " and " between isn't.
              <Text key={i} style={part.text === ' and ' ? null : styles.name}>
                {part.text}
              </Text>
            )
          )}
          {n.text}
          <Text style={styles.time}>{`  ${n.time}`}</Text>
        </Text>
      </View>

      {/* ── Right: unread dot, then the tape ── */}
      {n.unread && <View style={styles.unreadDot} />}
      {n.thumb ? (
        <Pressable
          onPress={onPressThumb ?? onPress}
          disabled={!(onPressThumb ?? onPress)}
          style={({ pressed }) => pressed && styles.pressed}
          hitSlop={8}
        >
          <Image
            source={{ uri: n.thumb }}
            style={styles.thumb}
            contentFit="cover"
            cachePolicy="memory-disk" // the same tape shows on many rows: load it once
            recyclingKey={n.reelId}
            transition={150}
          />
        </Pressable>
      ) : null}
    </View>
  );
}

/** A face from the row's `avatars` list (photo, or the default silhouette). */
function Face({ person, size, style }) {
  return <Avatar uri={person.uri} size={size} style={style} accessibilityLabel={person.name} />;
}

function getStyles(colors) {
  return StyleSheet.create({
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 14,
      paddingVertical: 10,
    },
    left: { width: AVATAR, height: AVATAR },
    middle: { flex: 1, alignSelf: 'stretch', justifyContent: 'center' },
    pressed: { opacity: 0.6 },
    // Stacked pair: back face top-left, front face bottom-right with a ring
    // in the background colour so the two read as separate circles.
    backFace: { position: 'absolute', top: 0, left: 0 },
    frontFace: { position: 'absolute', right: -2, bottom: -2, borderWidth: 2 },
    badge: {
      position: 'absolute',
      right: -3,
      bottom: -3,
      width: BADGE,
      height: BADGE,
      borderRadius: BADGE / 2,
      borderWidth: 2,
      alignItems: 'center',
      justifyContent: 'center',
    },
    iconTile: {
      width: AVATAR,
      height: AVATAR,
      borderRadius: AVATAR / 2,
      backgroundColor: colors.surfaceMuted,
      alignItems: 'center',
      justifyContent: 'center',
    },
    text: {
      flex: 1,
      ...FONTS.body,
      fontSize: 15,
      lineHeight: 20,
      color: colors.text,
    },
    name: { ...FONTS.display, color: colors.ink }, // bold (700), like Instagram usernames
    time: { ...FONTS.body, color: colors.textMuted },
    unreadDot: {
      width: 8,
      height: 8,
      borderRadius: 4,
      backgroundColor: colors.verified, // Instagram's blue
    },
    thumb: {
      width: THUMB_W,
      height: THUMB_H,
      borderRadius: 6,
      backgroundColor: colors.surfaceMuted,
    },
  });
}
