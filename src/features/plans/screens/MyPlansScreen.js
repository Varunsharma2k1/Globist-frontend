import React, { useCallback, useState } from 'react';
import { View, Text, FlatList, Pressable, RefreshControl, StyleSheet } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Users, ChevronRight, CheckCircle2 } from 'lucide-react-native';
import Header from '../../../components/Header';
import Skeleton from '../../../components/Skeleton';
import { useTheme } from '../../../hooks/useTheme';
import { FONTS, SPACING, RADIUS } from '../../../theme';
import { getMyPlans } from '../../../api/plans';
import EmptyNote from '../../regionHub/components/EmptyNote';
import { HubError } from '../../regionHub/components/HubSkeleton';

/** Every group plan I'm in, most recently active first. Refreshes on focus. */
export default function MyPlansScreen({ navigation }) {
  const { colors } = useTheme();
  const [plans, setPlans] = useState(null);
  const [error, setError] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      setPlans(await getMyPlans());
      setError(null);
    } catch (e) {
      setError(e);
    }
  }, []);
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const renderItem = ({ item: p }) => (
    <Pressable
      onPress={() => navigation.push('Plan', { planId: p._id })}
      style={({ pressed }) => [
        styles.row,
        { backgroundColor: colors.surfaceMuted },
        pressed && { opacity: 0.7 },
      ]}
      accessibilityRole="button"
    >
      <View style={[styles.icon, { backgroundColor: colors.surface }]}>
        {p.status === 'decided' ? (
          <CheckCircle2 size={20} color={colors.ink} />
        ) : (
          <Users size={20} color={colors.ink} />
        )}
      </View>
      <View style={styles.copy}>
        <Text style={[styles.title, { color: colors.text }]} numberOfLines={1}>
          {p.title}
        </Text>
        <Text style={[styles.meta, { color: colors.textMuted }]} numberOfLines={1}>
          {[
            p.region?.name,
            `${p.memberCount} ${p.memberCount === 1 ? 'member' : 'members'}`,
            p.status === 'decided' ? 'Decided' : `${p.itemCount} shortlisted`,
          ]
            .filter(Boolean)
            .join('  ·  ')}
        </Text>
      </View>
      <ChevronRight size={18} color={colors.textMuted} />
    </Pressable>
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Header title="My plans" onBack={navigation.goBack} />
      {error && !plans ? (
        <HubError onRetry={load} topInset={0} />
      ) : !plans ? (
        <View style={styles.list}>
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} width="100%" height={72} style={styles.skel} />
          ))}
        </View>
      ) : (
        <FlatList
          data={plans}
          keyExtractor={(p) => String(p._id)}
          renderItem={renderItem}
          contentContainerStyle={styles.list}
          ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={async () => {
                setRefreshing(true);
                await load();
                setRefreshing(false);
              }}
            />
          }
          ListEmptyComponent={
            <EmptyNote text="No plans yet. Open a region, tap “Plan a trip”, then + on any trip to plan it with friends." />
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  list: { padding: SPACING.md + 4, paddingBottom: SPACING.xxl },
  skel: { marginBottom: 10 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.md - 2,
    borderRadius: RADIUS.md,
  },
  icon: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  copy: { flex: 1, marginHorizontal: SPACING.md - 4 },
  title: { ...FONTS.semibold, fontSize: 16 },
  meta: { ...FONTS.body, fontSize: 13, marginTop: 2 },
});
