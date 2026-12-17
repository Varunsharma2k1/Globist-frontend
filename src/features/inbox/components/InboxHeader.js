import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Bell } from 'lucide-react-native';
import PressableScale from '../../../components/PressableScale';
import { useTheme } from '../../../hooks/useTheme';
import { SPACING, FONTS, RADIUS } from '../../../theme';
import { TYPE } from '../../../theme/typography';
import { TABS } from '../data/inboxData';
import { useTopInset } from '../../../hooks/useTopInset';

/**
 * The Inbox's top: the "Inbox" title with a bell at the top right (opens
 * Activity, with a red count when something is unread, like Instagram's
 * heart), then the Chats / Communities pills.
 */
export default function InboxHeader({
  activeTab,
  onChangeTab,
  unreadCountFor,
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
      <View style={styles.tabRow}>
        {TABS.map((t) => {
          const active = activeTab === t.key;
          const unreadCount = unreadCountFor(t.key);
          return (
            <TouchableOpacity
              key={t.key}
              style={[styles.tabBtn, active && styles.tabBtnActive]}
              onPress={() => onChangeTab(t.key)}
            >
              <Text style={[styles.tabBtnText, active && styles.tabBtnTextActive]}>{t.label}</Text>
              {unreadCount > 0 && (
                <View style={[styles.badge, active && styles.badgeActive]}>
                  <Text style={styles.badgeText}>{unreadCount}</Text>
                </View>
              )}
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

function getStyles(colors) {
  return StyleSheet.create({
    header: {
      paddingHorizontal: SPACING.md,
      paddingBottom: SPACING.md,
      borderBottomWidth: 1,
      borderBottomColor: colors.divider,
    },
    titleRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: SPACING.md,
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
      gap: SPACING.sm,
    },
    tabBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      paddingHorizontal: SPACING.md,
      paddingVertical: SPACING.xs + 4,
      borderRadius: RADIUS.pill,
      backgroundColor: colors.surfaceMuted,
    },
    tabBtnActive: {
      backgroundColor: colors.ink,
    },
    tabBtnText: {
      ...FONTS.bold,
      fontSize: 14,
      lineHeight: 19,
      color: colors.text,
    },
    tabBtnTextActive: {
      color: colors.inkContrast,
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
    badgeActive: {
      backgroundColor: 'rgba(255,255,255,0.25)',
    },
    badgeText: {
      ...FONTS.bold,
      fontSize: 12,
      lineHeight: 16,
      color: colors.white,
    },
  });
}
