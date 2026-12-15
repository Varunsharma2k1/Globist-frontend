import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { Image } from 'expo-image';
import { Plus } from 'lucide-react-native';
import { useTheme } from '../../../../hooks/useTheme';
import { absoluteMediaUrl } from '../../../../utils/mediaUrl';
import { FONTS, FONT_SIZE, SPACING } from '../../../../theme';

const SIZE = SPACING.lg + 2; // 26
const SHOWN = 4;

/** One round avatar (photo, else first initial). */
export function PersonAvatar({ person, size = SIZE, ring, style }) {
  const { colors } = useTheme();
  const box = { width: size, height: size, borderRadius: size / 2 };
  const uri = person?.avatar ? absoluteMediaUrl(person.avatar) : null;
  return (
    <View
      style={[
        styles.avatar,
        box,
        { backgroundColor: colors.ticket.pill, borderColor: ring },
        style,
      ]}
    >
      {uri ? (
        <Image source={{ uri }} style={box} contentFit="cover" cachePolicy="memory-disk" />
      ) : (
        <Text style={[styles.initial, { color: colors.ticket.cream, fontSize: size * 0.42 }]}>
          {(person?.name || '?').charAt(0).toUpperCase()}
        </Text>
      )}
    </View>
  );
}

/**
 * Who's on the pass: joined travellers' avatars overlapping, then a dashed
 * "+" for each seat still open (booker only). Tapping opens the group.
 */
export default function TravellerAvatars({ ticket, pal, onPress }) {
  const { colors } = useTheme();
  const open = Math.max(0, ticket.travellers - ticket.group.length);
  const people = ticket.group.slice(0, SHOWN);
  const slots = ticket.canInvite ? Math.min(open, Math.max(0, SHOWN - people.length)) : 0;
  const extra = ticket.group.length + open - people.length - slots;
  const label = `${ticket.group.length} of ${ticket.travellers} travellers on this pass${
    ticket.canInvite ? '. Invite co-travellers' : ''
  }`;
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      hitSlop={SPACING.sm}
      style={styles.row}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      {people.map((p, i) => (
        <PersonAvatar key={p._id || i} person={p} ring={pal.bg} style={i ? styles.overlap : null} />
      ))}
      {Array.from({ length: slots }, (_, i) => (
        <View
          key={`slot-${i}`}
          style={[
            styles.avatar,
            styles.slot,
            styles.overlap,
            { borderColor: colors.ticket.accent, backgroundColor: pal.bg },
          ]}
        >
          <Plus size={12} color={colors.ticket.accent} strokeWidth={2.5} />
        </View>
      ))}
      {extra > 0 ? <Text style={[styles.extra, { color: pal.muted }]}>+{extra}</Text> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', marginTop: 2 },
  avatar: {
    width: SIZE,
    height: SIZE,
    borderRadius: SIZE / 2,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  overlap: { marginLeft: -SPACING.sm },
  slot: { borderStyle: 'dashed', borderWidth: 1.5 },
  initial: { ...FONTS.semibold },
  extra: { ...FONTS.semibold, fontSize: FONT_SIZE.caption, marginLeft: SPACING.xs },
});
