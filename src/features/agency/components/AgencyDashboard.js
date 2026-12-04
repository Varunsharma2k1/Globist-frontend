import React from 'react';
import { View, Text, ActivityIndicator, Alert, StyleSheet } from 'react-native';
import {
  Mountain,
  CalendarCheck,
  PlusCircle,
  Building2,
  Eye,
  LogOut,
  Clock,
  BadgeCheck,
} from 'lucide-react-native';
import Button from '../../../components/Button';
import ProfileMenuList from '../../profile/components/ProfileMenuList';
import { useTheme } from '../../../hooks/useTheme';
import { SPACING, RADIUS, FONTS } from '../../../theme';
import { inr } from '../utils/portal';

/**
 * The agency's home in the Profile tab: set-up prompt until the business
 * profile exists, then real numbers from the server and its tools.
 */
export default function AgencyDashboard({
  navigation,
  agency,
  stats,
  loading,
  error,
  onRetry,
  logout,
}) {
  const { colors } = useTheme();
  const styles = getStyles(colors);

  if (loading) return <ActivityIndicator style={{ marginTop: SPACING.xl }} color={colors.ink} />;
  if (error) {
    return (
      <View style={styles.card}>
        <Text style={styles.body}>{error}</Text>
        <Button
          title="Try again"
          variant="outline"
          onPress={onRetry}
          style={{ marginTop: SPACING.md }}
        />
      </View>
    );
  }

  const confirmLogout = () =>
    Alert.alert('Log out?', 'You can sign back in anytime.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Log out', style: 'destructive', onPress: logout },
    ]);

  if (!agency) {
    return (
      <>
        <View style={styles.card}>
          <Building2 size={28} color={colors.ink} />
          <Text style={styles.title}>Set up your agency</Text>
          <Text style={styles.body}>
            Add your business details to start listing trips. We verify every agency before its
            trips go live to travellers.
          </Text>
          <Button
            title="Set up agency"
            onPress={() => navigation.navigate('AgencySetup')}
            style={{ marginTop: SPACING.md }}
          />
        </View>
        <ProfileMenuList
          items={[{ id: 'logout', label: 'Log Out', icon: LogOut, onPress: confirmLogout }]}
        />
      </>
    );
  }

  const s = stats || {};
  const tiles = [
    { label: 'Upcoming bookings', value: String(s.upcomingBookings || 0) },
    { label: 'Travellers coming', value: String(s.upcomingTravellers || 0) },
    { label: 'Total earned', value: inr(s.totalRevenue) },
    { label: 'Live trips', value: String(s.liveTrips || 0) },
    { label: 'Drafts & paused', value: String(s.draftTrips || 0) },
    { label: 'Rating', value: s.reviewCount ? `${Number(s.rating).toFixed(1)} ★` : '—' },
  ];

  const items = [
    {
      id: 'trips',
      label: 'My trips',
      icon: Mountain,
      onPress: () => navigation.navigate('AgencyPackages'),
    },
    {
      id: 'bookings',
      label: 'Bookings',
      icon: CalendarCheck,
      count: s.upcomingBookings || undefined,
      onPress: () => navigation.navigate('AgencyBookings'),
    },
    {
      id: 'new',
      label: 'Add a trip',
      icon: PlusCircle,
      onPress: () => navigation.navigate('AgencyTripEditor'),
    },
    {
      id: 'profile',
      label: 'Business profile',
      icon: Building2,
      onPress: () => navigation.navigate('AgencySetup'),
    },
    {
      id: 'page',
      label: 'See my public page',
      icon: Eye,
      onPress: () => navigation.navigate('AgencyProfile', { agency }),
    },
    { id: 'logout', label: 'Log Out', icon: LogOut, onPress: confirmLogout },
  ];

  return (
    <>
      <View style={styles.nameRow}>
        <Text style={styles.name} numberOfLines={1}>
          {agency.name}
        </Text>
        {agency.isVerified ? <BadgeCheck size={20} color={colors.verified} /> : null}
      </View>
      {!agency.isVerified && (
        <View style={styles.banner}>
          <Clock size={18} color={colors.accent} />
          <Text style={styles.bannerText}>
            We’re verifying your agency. You can build trips as drafts now; they go live once you’re
            verified.
          </Text>
        </View>
      )}
      <View style={styles.grid}>
        {tiles.map((t) => (
          <View key={t.label} style={styles.tile}>
            <Text style={styles.tileValue} numberOfLines={1} adjustsFontSizeToFit>
              {t.value}
            </Text>
            <Text style={styles.tileLabel}>{t.label}</Text>
          </View>
        ))}
      </View>
      <ProfileMenuList items={items} />
    </>
  );
}

function getStyles(colors) {
  return StyleSheet.create({
    card: {
      backgroundColor: colors.surfaceMuted,
      borderRadius: RADIUS.lg,
      padding: SPACING.lg,
      marginBottom: SPACING.lg,
      alignItems: 'flex-start',
    },
    title: { ...FONTS.display, fontSize: 20, color: colors.text, marginTop: SPACING.sm },
    body: {
      ...FONTS.body,
      fontSize: 14,
      lineHeight: 20,
      color: colors.textMuted,
      marginTop: SPACING.xs,
    },
    nameRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: SPACING.xs,
      marginBottom: SPACING.sm,
    },
    name: { ...FONTS.display, fontSize: 22, color: colors.text, flexShrink: 1 },
    banner: {
      flexDirection: 'row',
      gap: SPACING.sm,
      backgroundColor: colors.accentSoft,
      borderRadius: RADIUS.md,
      padding: SPACING.md,
      marginBottom: SPACING.md,
    },
    bannerText: { ...FONTS.body, flex: 1, fontSize: 13, lineHeight: 18, color: colors.text },
    grid: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm, marginBottom: SPACING.lg },
    tile: {
      width: '31.5%',
      backgroundColor: colors.surfaceMuted,
      borderRadius: RADIUS.md,
      paddingVertical: SPACING.md,
      paddingHorizontal: SPACING.sm,
    },
    tileValue: { ...FONTS.heading, fontSize: 18, color: colors.text },
    tileLabel: { ...FONTS.body, fontSize: 11, color: colors.textMuted, marginTop: 2 },
  });
}
