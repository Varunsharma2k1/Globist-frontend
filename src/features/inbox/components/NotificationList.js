import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '../../../hooks/useTheme';
import { FONTS, SPACING } from '../../../theme';
import NotificationRow from './NotificationRow';
import { groupBySection } from '../hooks/useNotifications';

/**
 * The Notifications tab: rows split under "Today", "Last 7 days",
 * "Last 30 days", "Older" headings, Instagram-style. rowPress / avatarPress /
 * thumbPress each get the notification and return a function (or undefined
 * = not tappable); onPressPerson gets the person whose name was tapped.
 */
export default function NotificationList({
  notifications,
  rowPress,
  avatarPress,
  thumbPress,
  onPressPerson,
}) {
  const { colors } = useTheme();
  const sections = groupBySection(notifications);

  return (
    <View>
      {sections.map((section, i) => (
        <View key={section.title} style={i > 0 && { marginTop: SPACING.md }}>
          <Text style={[styles.heading, { color: colors.heading }]}>{section.title}</Text>
          {section.data.map((n) => (
            <NotificationRow
              key={n.id}
              notification={n}
              onPress={rowPress(n)}
              onPressAvatar={avatarPress(n)}
              onPressThumb={thumbPress(n)}
              onPressPerson={onPressPerson}
            />
          ))}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  heading: {
    ...FONTS.display, // bold, like Instagram's section titles
    fontSize: 17,
    lineHeight: 22,
    marginBottom: SPACING.sm,
  },
});
