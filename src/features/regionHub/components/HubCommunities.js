import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { Image } from 'expo-image';
import JoinButton from '../../communities/components/JoinButton';
import { useCommunityData, useCommunityActions } from '../../../hooks/useCommunities';
import { getCommunity } from '../../../data/communities';
import { useTheme } from '../../../hooks/useTheme';
import { FONTS, SPACING, RADIUS } from '../../../theme';
import { compact } from '../utils/hubStyle';

/**
 * Communities tied to the region. Join state and live counts come from the
 * shared CommunitiesContext (optimistic join, rolls back on error), so this
 * list, Home and the community page always agree. The hub payload only
 * contributes "posts today".
 */
export default function HubCommunities({ items, onOpen }) {
  const { colors } = useTheme();
  const { isJoined, memberCount, onlineCount } = useCommunityData();
  const { toggleJoin } = useCommunityActions();

  return (
    <View>
      {items.map((row, i) => {
        const c = getCommunity(row.slug);
        if (!c) return null;
        const members = memberCount(c) || row.members;
        const online = onlineCount(c) || row.online;
        const line = [
          `${compact(members)} member${members === 1 ? '' : 's'}`,
          online ? `${compact(online)} online` : null,
          row.postsToday ? `${row.postsToday} new today` : null,
        ]
          .filter(Boolean)
          .join('  ·  ');
        return (
          <Pressable
            key={row.slug}
            onPress={() => onOpen(c)}
            style={({ pressed }) => [
              styles.row,
              i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.divider },
              pressed && { opacity: 0.6 },
            ]}
            accessibilityRole="button"
          >
            <Image transition={200} source={c.cover} style={styles.cover} contentFit="cover" />
            <View style={styles.copy}>
              <Text style={[styles.name, { color: colors.text }]} numberOfLines={1}>
                {c.name}
              </Text>
              <Text style={[styles.meta, { color: colors.textMuted }]} numberOfLines={1}>
                {line}
              </Text>
            </View>
            <JoinButton compact joined={isJoined(c.id)} onPress={() => toggleJoin(c.id)} />
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: SPACING.sm + 4 },
  cover: { width: 46, height: 46, borderRadius: RADIUS.sm + 4 },
  copy: { flex: 1, marginHorizontal: SPACING.md - 4 },
  name: { ...FONTS.semibold, fontSize: 15 },
  meta: { ...FONTS.body, fontSize: 12.5, marginTop: 2 },
});
