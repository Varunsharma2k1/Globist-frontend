import React, { useState } from 'react';
import { View, Text, Image, TouchableOpacity, StyleSheet } from 'react-native';
import { Music2, MapPin } from 'lucide-react-native';
import { SPACING, RADIUS, FONTS } from '../../../theme';
import { initialsOf } from '../utils/reelFormat';
import CreatorTierBadge from './CreatorTierBadge';
import ReelFadingName from './ReelFadingName';
import { useNavigation } from '@react-navigation/native';
import { useFollow, isServerUserId } from '../../../context/FollowContext';
import { useRequireAuth } from '../../../hooks/useRequireAuth';

/**
 * Bottom-left caption block: creator row (avatar, handle, tier, follow),
 * an expandable caption, location, and music attribution. Sits in normal
 * flow beside the actions rail; the agency/booking info lives in
 * ReelBookingBar underneath.
 */
export default function ReelInfoOverlay({ reel, onCreatorPress }) {
  const navigation = useNavigation();
  const { meId, isFollowing, toggle } = useFollow();
  const { requireAuth } = useRequireAuth(navigation);
  const creatorId = reel.user?._id;
  // Only real accounts can be followed, and never yourself.
  const canFollow = isServerUserId(creatorId) && String(creatorId) !== meId;
  const following = canFollow && isFollowing(creatorId);
  const onFollow = () => requireAuth({ name: 'MainTabs' }) && toggle(creatorId);
  const [expanded, setExpanded] = useState(false);
  const handle = reel.creatorHandle || '@explorer';
  const avatarUri = reel.user?.avatar;

  return (
    <View style={styles.info} pointerEvents="box-none">
      <View style={styles.creatorRow}>
        <View style={styles.creatorTap}>
          <TouchableOpacity
            onPress={() => onCreatorPress && onCreatorPress(reel)}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel={`Open ${handle}'s profile`}
          >
            {avatarUri ? (
              <Image source={{ uri: avatarUri }} style={styles.avatar} />
            ) : (
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>{initialsOf(handle)}</Text>
              </View>
            )}
          </TouchableOpacity>
          <ReelFadingName name={handle} onPress={() => onCreatorPress && onCreatorPress(reel)} />
        </View>
        <View style={styles.tierBadgeWrap}>
          <CreatorTierBadge tier={reel.creatorTier} />
        </View>
        {canFollow ? (
          <TouchableOpacity
            style={[styles.followBtn, following && styles.followingBtn]}
            onPress={onFollow}
            activeOpacity={0.7}
          >
            <Text style={[styles.followText, following && styles.followingText]}>
              {following ? 'Following' : 'Follow'}
            </Text>
          </TouchableOpacity>
        ) : null}
      </View>

      <TouchableOpacity activeOpacity={0.9} onPress={() => setExpanded((v) => !v)}>
        <Text style={styles.caption} numberOfLines={expanded ? 6 : 2}>
          {reel.caption || 'Exploring majestic mountain views.'}
        </Text>
      </TouchableOpacity>

      <View style={styles.metaRow}>
        {reel.location ? (
          <View style={styles.metaItem}>
            <MapPin size={12} color="rgba(255,255,255,0.8)" />
            <Text style={styles.metaText} numberOfLines={1}>
              {reel.location}
            </Text>
          </View>
        ) : null}
        <View style={[styles.metaItem, styles.musicItem]}>
          <Music2 size={12} color="rgba(255,255,255,0.75)" />
          <Text style={styles.metaText} numberOfLines={1}>
            {reel.musicTitle || 'Original Travel Sound'}
          </Text>
        </View>
      </View>
    </View>
  );
}

const TEXT_SHADOW = {
  textShadowColor: 'rgba(0,0,0,0.45)',
  textShadowOffset: { width: 0, height: 1 },
  textShadowRadius: 3,
};

const styles = StyleSheet.create({
  info: {
    flex: 1,
    minWidth: 0,
    paddingLeft: SPACING.md,
    paddingRight: SPACING.sm,
  },
  creatorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  creatorTap: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 1,
    marginRight: SPACING.xs,
  },
  avatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: SPACING.sm,
  },
  avatarText: {
    ...FONTS.bold,
    fontSize: 14,
    lineHeight: 19,
    color: '#FFFFFF',
  },
  tierBadgeWrap: {
    flexShrink: 0,
    marginRight: SPACING.sm,
  },
  followBtn: {
    flexShrink: 0,
    marginLeft: 'auto',
    paddingHorizontal: SPACING.sm + 2,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: '#FFFFFF',
  },
  followingBtn: {
    borderColor: 'rgba(255,255,255,0.4)',
    backgroundColor: 'rgba(255,255,255,0.15)',
  },
  followText: {
    ...FONTS.heading,
    fontSize: 12,
    lineHeight: 16,
    color: '#FFFFFF',
  },
  followingText: {
    color: 'rgba(255,255,255,0.8)',
  },
  caption: {
    ...FONTS.body,
    fontSize: 14,
    color: '#FFFFFF',
    marginBottom: SPACING.sm,
    lineHeight: 20,
    ...TEXT_SHADOW,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    flexShrink: 1,
  },
  musicItem: {
    flex: 1,
  },
  metaText: {
    ...FONTS.body,
    fontSize: 12,
    lineHeight: 16,
    color: 'rgba(255,255,255,0.8)',
    flexShrink: 1,
    ...TEXT_SHADOW,
  },
});
