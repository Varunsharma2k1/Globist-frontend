import React from 'react';
import { View, Text, Alert, StyleSheet } from 'react-native';
import { Building2, Eye, LogOut } from 'lucide-react-native';
import Button from '../../../components/Button';
import { useTheme } from '../../../hooks/useTheme';
import { absoluteMediaUrl } from '../../../utils/mediaUrl';
import { SPACING, FONTS, TYPE } from '../../../theme';
import { SectionTitle, RowGroup } from '../../profile/components/ProfileSections';
import { HeroButton } from '../../profile/components/ProfileHero';
import PartnerPassCard from './partner/PartnerPassCard';
import SetupChecklist from './partner/SetupChecklist';
import Ledger from './partner/Ledger';
import PartnerSkeleton from './partner/PartnerSkeleton';
import { partnerCard } from './partner/partnerCard';
import { passInfo, ledgerRows, setupSteps, actionPills } from '../utils/partnerItems';

/**
 * The business partner's home in the Profile tab: partner pass, set-up
 * checklist, numbers, actions and links, in the Profile tab's own style.
 * Same data (/agency/me) and the same screens as before.
 */
export default function AgencyDashboard({
  navigation,
  user,
  agency,
  stats,
  kinds: agencyKinds,
  stays,
  payout,
  avatar,
  loading,
  error,
  onRetry,
  logout,
}) {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const go = (name, params) => () => navigation.navigate(name, params);

  if (loading) return <PartnerSkeleton />;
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
  const logoutRow = { id: 'logout', Icon: LogOut, title: 'Log out', onPress: confirmLogout };

  if (!agency) {
    return (
      <>
        <View style={styles.card}>
          <Building2 size={26} color={colors.ink} />
          <Text style={styles.title}>Set up your business</Text>
          <Text style={styles.body}>
            Travel agency, hostel or both: add your details to start listing. We verify every
            business before its listings go live to travellers.
          </Text>
          <Button
            title="Set up business"
            onPress={go('AgencySetup')}
            style={{ marginTop: SPACING.md }}
          />
        </View>
        <SectionTitle>Account</SectionTitle>
        <RowGroup rows={[logoutRow]} />
      </>
    );
  }

  const kinds = agencyKinds?.length ? agencyKinds : ['trips'];
  const setup = setupSteps(kinds, { agency, stats, stays, payout }, go);
  const more = [
    {
      id: 'profile',
      Icon: Building2,
      title: 'Business profile',
      sub: 'Name, city, phone, GSTIN',
      onPress: go('AgencySetup'),
    },
    {
      id: 'page',
      Icon: Eye,
      title: 'See my public page',
      sub: 'What travellers see',
      onPress: go('AgencyProfile', { agency }),
    },
    logoutRow,
  ];

  return (
    <>
      <PartnerPassCard
        pass={passInfo(agency, payout)}
        logo={absoluteMediaUrl(user?.avatar)}
        onPress={go('AgencyProfile', { agency })}
        onPickPhoto={avatar?.pick}
        uploading={avatar?.uploading}
      />
      <SetupChecklist steps={setup.steps} done={setup.done} />

      <SectionTitle>Overview</SectionTitle>
      <Ledger rows={ledgerRows(kinds, stats, stays, go)} />

      <SectionTitle>Manage</SectionTitle>
      <View style={styles.actions}>
        {actionPills(kinds, go, stays).map((a) => (
          <View key={a.id} style={styles.action}>
            <HeroButton label={a.label} filled={a.filled} onPress={a.onPress} />
          </View>
        ))}
      </View>

      <SectionTitle>Business</SectionTitle>
      <RowGroup rows={more} />
    </>
  );
}

function getStyles(colors) {
  return StyleSheet.create({
    card: { ...partnerCard(colors), padding: SPACING.lg, alignItems: 'flex-start' },
    title: { ...FONTS.heading, ...TYPE.headline, color: colors.ink, marginTop: SPACING.sm },
    body: { ...FONTS.body, ...TYPE.subhead, color: colors.textMuted, marginTop: SPACING.xs },
    actions: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm },
    action: { width: '48%', flexGrow: 1 },
  });
}
