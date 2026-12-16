import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Medal } from 'lucide-react-native';
import { useTheme } from '../../../hooks/useTheme';
import { SPACING, RADIUS, FONTS } from '../../../theme';
import Avatar from '../../../components/Avatar';

// Explorer tier → medal colour.
const TIER_COLOR = { bronze: '#CD7F32', silver: '#A8A9AD', gold: '#E0A800', elite: '#7C5CFF' };

// Account type → label shown on the profile (stored values stay 'traveler' etc.).
const ROLE_LABEL = { traveler: 'Traveller', creator: 'Creator', agency: 'Agency' };

export default function ProfileCard({ user }) {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const tier = (user?.explorerTier || 'bronze').toLowerCase();

  return (
    <View style={styles.profileCard}>
      <Avatar uri={user?.avatar} size={80} style={styles.avatar} />
      <Text style={styles.name}>{user?.name || 'Explorer User'}</Text>
      {user?.role !== 'agency' && (
        <View style={styles.tagRow}>
          <View style={styles.tierIcon} accessibilityLabel={`${tier} explorer`}>
            <Medal size={18} color={TIER_COLOR[tier] || TIER_COLOR.bronze} strokeWidth={2.2} />
          </View>
          <View style={styles.roleBadge}>
            <Text style={styles.roleBadgeText}>
              {(ROLE_LABEL[user?.role] || 'Traveller').toUpperCase()}
            </Text>
          </View>
        </View>
      )}
    </View>
  );
}

function getStyles(colors) {
  return StyleSheet.create({
    profileCard: {
      alignItems: 'center',
      backgroundColor: colors.surface,
      borderRadius: RADIUS.md,
      padding: SPACING.lg,
      shadowColor: colors.ink,
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.06,
      shadowRadius: 10,
      elevation: 2,
    },
    avatar: { marginBottom: SPACING.sm },
    name: {
      ...FONTS.heading,
      fontSize: 18,
      lineHeight: 23,
      color: colors.ink,
    },
    tagRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: SPACING.sm,
      marginTop: SPACING.sm + 2,
    },
    roleBadge: {
      backgroundColor: colors.surfaceMuted,
      paddingHorizontal: SPACING.sm + 4,
      paddingVertical: SPACING.xs + 2,
      borderRadius: RADIUS.pill,
    },
    roleBadgeText: {
      ...FONTS.heading,
      fontSize: 14,
      lineHeight: 19,
      color: colors.text,
      letterSpacing: 0.3,
    },
    tierIcon: {
      width: 32,
      height: 32,
      borderRadius: 16,
      backgroundColor: colors.surfaceMuted,
      alignItems: 'center',
      justifyContent: 'center',
    },
  });
}
