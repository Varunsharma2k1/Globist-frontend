import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Film,
  Compass,
  Briefcase,
  Video,
  Phone,
  Lock,
  ChevronRight,
  Users,
} from 'lucide-react-native';
import Header from '../components/Header';
import Card from '../components/Card';
import { SPACING, FONTS, LAYOUT } from '../theme';
import { useTheme } from '../hooks/useTheme';
import { useRequireAuth } from '../hooks/useRequireAuth';
import { useAuth } from '../hooks/useAuth';

export default function MenuScreen({ navigation }) {
  const { colors, typography } = useTheme();
  const styles = getStyles(colors);
  const insets = useSafeAreaInsets();
  const { requireAuth } = useRequireAuth(navigation);
  const { user } = useAuth();
  const isAgency = user?.role === 'agency';
  const menuItems = [
    {
      icon: Users,
      title: 'My Trip Plans',
      action: () => requireAuth({ name: 'MyPlans' }) && navigation.navigate('MyPlans'),
    },
    { icon: Film, title: 'Explore Tapes Feed', action: () => navigation.navigate('Reels') },
    { icon: Compass, title: 'Discover Destinations', action: () => navigation.navigate('Explore') },
    // Agencies don't post tapes, and don't book trips.
    !isAgency && {
      icon: Briefcase,
      title: 'My Booked Trips',
      action: () => navigation.navigate('ProfileTrips', { kind: 'booked' }),
    },
    !isAgency && {
      icon: Video,
      title: 'Post a Travel Tape',
      action: () => requireAuth({ name: 'PostReel' }) && navigation.navigate('PostReel'),
    },
    { icon: Phone, title: 'Customer Support & FAQ', action: () => {} },
    { icon: Lock, title: 'Privacy Policy & Terms', action: () => {} },
  ].filter(Boolean);

  return (
    <View style={styles.container}>
      <Header title="Settings & Menu" onBack={() => navigation.goBack()} />
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: SPACING.lg + insets.bottom }]}
      >
        <Text style={[typography.h3, { marginBottom: SPACING.md }]}>App Navigation</Text>

        {menuItems.map((item, index) => {
          const Icon = item.icon;
          return (
            <Card key={index} style={styles.menuRow} onPress={item.action}>
              <View style={styles.menuLeft}>
                <Icon size={18} color={colors.ink} strokeWidth={1.75} />
                <Text style={styles.itemTitle}>{item.title}</Text>
              </View>
              <ChevronRight size={18} color={colors.textMuted} />
            </Card>
          );
        })}

        <View style={styles.footer}>
          <Text style={styles.versionText}>TripTape Mobile v1.0.0 (Production Ready)</Text>
          <Text style={styles.platformText}>iOS & Android Build • Powered by Expo & Node.js</Text>
        </View>
      </ScrollView>
    </View>
  );
}

function getStyles(colors) {
  return StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    content: {
      padding: SPACING.lg,
      width: '100%',
      maxWidth: LAYOUT.contentMaxWidth,
      alignSelf: 'center',
    },
    menuRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    menuLeft: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: SPACING.sm,
    },
    itemTitle: {
      ...FONTS.semibold,
      fontSize: 14,
      lineHeight: 19,
      color: colors.ink,
    },
    footer: {
      marginTop: SPACING.xl,
      alignItems: 'center',
    },
    versionText: {
      ...FONTS.semibold,
      fontSize: 12,
      lineHeight: 16,
      color: colors.textMuted,
    },
    platformText: {
      ...FONTS.body,
      fontSize: 12,
      lineHeight: 16,
      color: colors.textMuted,
      marginTop: 2,
    },
  });
}
