import React, { useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import { Bell } from 'lucide-react-native';
import PressableScale from '../../../components/PressableScale';
import { useTheme } from '../../../hooks/useTheme';
import { SPACING, FONTS } from '../../../theme';
import { TYPE } from '../../../theme/typography';
import { TABS } from '../data/inboxData';
import { useTopInset } from '../../../hooks/useTopInset';

const INDICATOR_HEIGHT = 2;

/**
 * The Inbox's top: the "Inbox" title with a bell at the top right (opens
 * Activity, with a red count when something is unread, like Instagram's
 * heart), then the two top-level tabs, Chats and Communities.
 *
 * The tabs split the full width equally (50% each, since there are two).
 * The line under the active tab follows the pages as you swipe: `progress`
 * is how far the pager has scrolled, in pages (0 = Chats, 1 = Communities).
 */
export default function InboxHeader({
  activeTab,
  onChangeTab,
  unreadCountFor,
  progress,
  unreadActivity = 0,
  onPressActivity,
}) {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const topInset = useTopInset();

  return (
    <View style={[styles.header, { paddingTop: topInset + SPACING.sm }]}>
      <View style={styles.titleRow}>
        <Text style={styles.headerTitle}>Inbox</Text>
        <PressableScale
          onPress={onPressActivity}
          style={styles.bellBtn}
          scaleTo={0.9}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={unreadActivity > 0 ? `Activity, ${unreadActivity} new` : 'Activity'}
        >
          <Bell size={24} color={colors.ink} strokeWidth={1.9} />
          {unreadActivity > 0 && (
            <View style={styles.bellBadge} pointerEvents="none">
              <Text style={styles.badgeText}>{unreadActivity > 9 ? '9+' : unreadActivity}</Text>
            </View>
          )}
        </PressableScale>
      </View>
      <InboxTabs
        activeTab={activeTab}
        onChangeTab={onChangeTab}
        unreadCountFor={unreadCountFor}
        progress={progress}
        styles={styles}
      />
    </View>
  );
}

/** Equal-width tabs with an underline that tracks the pager. */
function InboxTabs({ activeTab, onChangeTab, unreadCountFor, progress, styles }) {
  const [rowWidth, setRowWidth] = useState(0);
  const tabWidth = rowWidth / TABS.length;
  // Halfway through a swipe the line is halfway between the two tabs.
  const indicatorStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: progress.value * tabWidth }],
  }));

  return (
    <View
      style={styles.tabRow}
      accessibilityRole="tablist"
      onLayout={(e) => setRowWidth(e.nativeEvent.layout.width)}
    >
      {TABS.map((t) => {
        const active = activeTab === t.key;
        const unreadCount = unreadCountFor(t.key);
        return (
          <PressableScale
            key={t.key}
            style={styles.tabBtn}
            scaleTo={0.97}
            onPress={() => onChangeTab(t.key)}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            accessibilityLabel={unreadCount > 0 ? `${t.label}, ${unreadCount} unread` : t.label}
          >
            <Text style={[styles.tabBtnText, active && styles.tabBtnTextActive]}>{t.label}</Text>
            {unreadCount > 0 && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{unreadCount > 99 ? '99+' : unreadCount}</Text>
              </View>
            )}
          </PressableScale>
        );
      })}
      {tabWidth > 0 && (
        <Animated.View
          pointerEvents="none"
          style={[styles.indicator, { width: tabWidth }, indicatorStyle]}
        />
      )}
    </View>
  );
}

function getStyles(colors) {
  return StyleSheet.create({
    header: {
      // No side padding here: the tabs run edge to edge. The title row pads itself.
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: colors.divider,
    },
    titleRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: SPACING.md,
      marginBottom: SPACING.sm,
    },
    headerTitle: {
      ...TYPE.hero,
      color: colors.heading,
    },
    bellBtn: { padding: 6 },
    // Red count on the bell's top-right corner (same look as the nav bar's).
    bellBadge: {
      position: 'absolute',
      top: 0,
      right: -2,
      minWidth: 18,
      height: 18,
      borderRadius: 9,
      paddingHorizontal: 4,
      backgroundColor: colors.error,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 2,
      borderColor: colors.background,
    },
    tabRow: {
      flexDirection: 'row',
    },
    // flex: 1 on each tab = equal shares of the width (50/50 for two tabs).
    tabBtn: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      minHeight: 44, // comfortable tap target
      paddingVertical: SPACING.sm,
    },
    tabBtnText: {
      ...FONTS.bold,
      fontSize: 15,
      lineHeight: 20,
      color: colors.textMuted,
    },
    tabBtnTextActive: {
      color: colors.ink,
    },
    // The line under the active tab, sitting on the header's bottom border.
    indicator: {
      position: 'absolute',
      left: 0,
      bottom: 0,
      height: INDICATOR_HEIGHT,
      borderRadius: INDICATOR_HEIGHT,
      backgroundColor: colors.ink,
    },
    badge: {
      minWidth: 18,
      height: 18,
      borderRadius: 9,
      paddingHorizontal: 4,
      backgroundColor: colors.error,
      alignItems: 'center',
      justifyContent: 'center',
    },
    badgeText: {
      ...FONTS.bold,
      fontSize: 12,
      lineHeight: 16,
      color: colors.white,
    },
  });
}
