import React, { useEffect, useRef, useState } from 'react';
import { View, Text, Image, Pressable, Share, Animated, StyleSheet } from 'react-native';
import { ArrowLeft, Share2, TrendingUp, Clock, Info } from 'lucide-react-native';
import JoinButton from './JoinButton';
import { confirmDialog } from '../../../components/ConfirmDialog';
import { FEED_SORTS, FEED_ORDER_EXPLAINER } from '../../../data/communities';
import { useTheme } from '../../../hooks/useTheme';
import { SPACING, RADIUS, FONTS, LAYOUT } from '../../../theme';
import { compact, membersLabel } from '../utils/format';
import { useTopInset } from '../../../hooks/useTopInset';

// The feed orders (data/communities FEED_SORTS) with their icons.
const SORT_ICONS = { trending: TrendingUp, new: Clock };
const SORTS = FEED_SORTS.map((s) => ({
  key: s.id,
  label: s.label,
  summary: s.summary,
  Icon: SORT_ICONS[s.id],
}));

/** The longer explanation, in a plain dialog with one button. */
const showHowItWorks = () =>
  confirmDialog({
    title: 'How posts are ordered',
    message: FEED_ORDER_EXPLAINER,
    confirmLabel: 'Got it',
    cancelLabel: null,
  });

/**
 * Top of a community page: banner, avatar, name, stats, a full-width Join
 * button, about, then the Trending / New tabs with a line saying how the
 * chosen one orders posts.
 */
export default function CommunityHeader({
  community,
  joined,
  members,
  online = 0,
  sort,
  onSort,
  onBack,
  onToggleJoin,
}) {
  const topInset = useTopInset();
  const { colors } = useTheme();
  const styles = getStyles(colors);

  // Joining is one tap. Leaving asks first: "Joined" is easy to tap by
  // mistake, and leaving drops the community from your Inbox.
  const onPressJoin = () => {
    if (!joined) return onToggleJoin();
    confirmDialog({
      title: `Leave ${community.name}?`,
      message: "You'll stop seeing it in your Inbox.",
      confirmLabel: 'Leave',
    }).then((ok) => ok && onToggleJoin());
  };

  return (
    <View>
      <View>
        <Image source={community.cover} style={styles.banner} resizeMode="cover" />
        <View style={styles.bannerShade} />
        <View style={[styles.topBar, { top: topInset + 8 }]}>
          <Pressable style={styles.roundBtn} onPress={onBack} accessibilityLabel="Back">
            <ArrowLeft size={20} color="#FFFFFF" />
          </Pressable>
          <Pressable
            style={styles.roundBtn}
            onPress={() =>
              Share.share({
                message: `Join c/${community.handle} on TripTape: ${community.tagline}`,
              })
            }
            accessibilityLabel="Share community"
          >
            <Share2 size={18} color="#FFFFFF" />
          </Pressable>
        </View>
      </View>

      <View style={styles.info}>
        <Image source={community.cover} style={styles.avatar} />
        <Text style={styles.name}>{community.name}</Text>
        <Text style={styles.stats}>
          c/{community.handle} · <Text style={styles.statsStrong}>{membersLabel(members)}</Text>
          {online > 0 ? (
            <>
              {' · '}
              <Text style={styles.statsStrong}>{compact(online)}</Text> online
            </>
          ) : null}
        </Text>
        {/* Below the banner, full width: easy to find and to tap. */}
        <View style={styles.joinRow}>
          <JoinButton joined={joined} onPress={onPressJoin} block />
        </View>
        <Text style={styles.about} numberOfLines={3}>
          {community.about}
        </Text>
      </View>

      {/* iOS-style segmented control with a sliding thumb. Below it, always
          shown: how the chosen order puts posts on the page, and "How it works". */}
      <View style={styles.sortWrap}>
        <SortSwitch sort={sort} onSort={onSort} colors={colors} styles={styles} />
        <Text style={styles.sortSummary} accessibilityLiveRegion="polite">
          {SORTS.find((x) => x.key === sort)?.summary}
        </Text>
        <Pressable
          onPress={showHowItWorks}
          style={styles.howBtn}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="How posts are ordered"
        >
          <Info size={14} color={colors.ink} />
          <Text style={styles.howText}>How it works</Text>
        </Pressable>
      </View>
    </View>
  );
}

function SortSwitch({ sort, onSort, colors, styles }) {
  const [width, setWidth] = useState(0);
  const index = Math.max(
    0,
    SORTS.findIndex((x) => x.key === sort)
  );
  const pos = useRef(new Animated.Value(index)).current;
  const itemW = width ? (width - 8) / SORTS.length : 0;

  useEffect(() => {
    Animated.spring(pos, {
      toValue: index,
      useNativeDriver: true,
      stiffness: 280,
      damping: 26,
      mass: 0.8,
    }).start();
  }, [index, pos]);

  return (
    <View
      style={styles.segment}
      accessibilityRole="tablist"
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
    >
      {itemW ? (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.thumb,
            {
              width: itemW,
              transform: [
                {
                  translateX: pos.interpolate({
                    inputRange: [0, SORTS.length - 1],
                    outputRange: [0, itemW * (SORTS.length - 1)],
                  }),
                },
              ],
            },
          ]}
        />
      ) : null}
      {SORTS.map(({ key, label, Icon }) => {
        const active = key === sort;
        return (
          <Pressable
            key={key}
            onPress={() => {
              if (active) return;
              onSort(key);
            }}
            style={styles.segmentItem}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
          >
            <Icon size={14} color={active ? colors.ink : colors.textMuted} />
            <Text style={[styles.sortText, { color: active ? colors.ink : colors.textMuted }]}>
              {label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

function getStyles(colors) {
  return StyleSheet.create({
    banner: { width: '100%', height: 170, backgroundColor: colors.surfaceMuted },
    bannerShade: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(0,0,0,0.18)' },
    topBar: {
      position: 'absolute',
      left: SPACING.md,
      right: SPACING.md,
      flexDirection: 'row',
      justifyContent: 'space-between',
    },
    roundBtn: {
      width: 38,
      height: 38,
      borderRadius: 19,
      backgroundColor: 'rgba(0,0,0,0.42)',
      alignItems: 'center',
      justifyContent: 'center',
    },
    info: {
      paddingHorizontal: SPACING.lg,
      width: '100%',
      maxWidth: LAYOUT.contentMaxWidth,
      alignSelf: 'center',
    },
    avatar: {
      marginTop: -32, // overlaps the banner's bottom edge
      width: 64,
      height: 64,
      borderRadius: 18,
      borderWidth: 3,
      borderColor: colors.background,
      backgroundColor: colors.surfaceMuted,
    },
    joinRow: { marginTop: SPACING.md },
    name: {
      ...FONTS.bold,
      fontSize: 28,
      lineHeight: 34,
      color: colors.ink,
      marginTop: SPACING.md,
    },
    stats: {
      ...FONTS.body,
      fontSize: 14,
      lineHeight: 19,
      color: colors.textMuted,
      marginTop: SPACING.xs,
    },
    statsStrong: { ...FONTS.semibold, color: colors.text },
    about: {
      ...FONTS.body,
      fontSize: 14,
      lineHeight: 20,
      color: colors.text,
      marginTop: SPACING.md,
    },
    sortWrap: {
      paddingHorizontal: SPACING.lg,
      paddingTop: SPACING.lg,
      paddingBottom: SPACING.sm,
      width: '100%',
      maxWidth: LAYOUT.contentMaxWidth,
      alignSelf: 'center',
    },
    segment: {
      flexDirection: 'row',
      padding: 4,
      borderRadius: RADIUS.pill,
      backgroundColor: colors.surfaceMuted,
    },
    segmentItem: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      paddingVertical: SPACING.sm,
      borderRadius: RADIUS.pill,
    },
    thumb: {
      position: 'absolute',
      top: 4,
      bottom: 4,
      left: 4,
      borderRadius: RADIUS.pill,
      backgroundColor: colors.surface,
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.08,
      shadowRadius: 6,
      elevation: 1,
    },
    sortText: { ...FONTS.semibold, fontSize: 14, lineHeight: 19 },
    // Full text colour and 14 px (not a faint caption): anyone should be able to read it.
    sortSummary: {
      ...FONTS.body,
      fontSize: 14,
      lineHeight: 20,
      color: colors.text,
      marginTop: SPACING.md,
      textAlign: 'center',
    },
    howBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      alignSelf: 'center',
      gap: 6,
      marginTop: SPACING.xs,
      paddingVertical: SPACING.xs,
    },
    howText: {
      ...FONTS.semibold,
      fontSize: 13,
      lineHeight: 18,
      color: colors.ink,
      textDecorationLine: 'underline',
    },
  });
}
