import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { Image } from 'expo-image';
import { ChevronRight } from 'lucide-react-native';
import { useCommunityData } from '../../../hooks/useCommunities';
import { useTheme } from '../../../hooks/useTheme';
import { FONTS, SPACING } from '../../../theme';
import { membersLabel } from '../../communities/utils/format';

const COVER = 52;
const LINE_DARK = 'rgba(235, 235, 245, 0.18)';
const LINE_LIGHT = 'rgba(0, 0, 0, 0.12)';

/** A joined community in the Inbox (flat row, like chats); opens its page. */
export default function CommunityRow({ community, divider, onPress }) {
  const { colors } = useTheme();
  const { memberCount } = useCommunityData();

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.surfaceMuted }]}
      accessibilityRole="button"
      accessibilityLabel={`Open ${community.name}`}
    >
      <Image
        source={community.cover}
        style={[styles.cover, { backgroundColor: colors.surfaceMuted }]}
        contentFit="cover"
        transition={150}
      />
      <View style={styles.body}>
        <Text style={[styles.name, { color: colors.heading }]} numberOfLines={1}>
          {community.name}
        </Text>
        <Text style={[styles.meta, { color: colors.textMuted }]} numberOfLines={1}>
          {membersLabel(memberCount(community))}
        </Text>
      </View>
      <ChevronRight size={18} color={colors.textMuted} />
      {divider ? (
        <View
          pointerEvents="none"
          style={[
            styles.divider,
            { backgroundColor: colors.mode === 'dark' ? LINE_DARK : LINE_LIGHT },
          ]}
        />
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  // Full-width line under the row, edge to edge (the list pads rows by SPACING.sm).
  divider: {
    position: 'absolute',
    bottom: 0,
    left: -SPACING.sm,
    right: -SPACING.sm,
    height: StyleSheet.hairlineWidth * 2,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md - 2,
    paddingHorizontal: SPACING.sm + 2,
    paddingVertical: SPACING.sm + 2,
    borderRadius: 20,
  },
  cover: { width: COVER, height: COVER, borderRadius: 16 },
  body: { flex: 1, gap: 3 },
  name: { ...FONTS.semibold, fontSize: 16, lineHeight: 21 },
  meta: { ...FONTS.body, fontSize: 14, lineHeight: 19 },
});
