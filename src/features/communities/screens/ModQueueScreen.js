import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  Alert,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Header from '../../../components/Header';
import * as api from '../../../api/communities';
import { useCommunities } from '../../../hooks/useCommunities';
import { useTheme } from '../../../hooks/useTheme';
import { getCommunity, REPORT_REASONS } from '../../../data/communities';
import { SPACING, RADIUS, FONTS, LAYOUT } from '../../../theme';

const REASON_LABEL = Object.fromEntries(REPORT_REASONS.map((r) => [r.id, r.label]));
/** { fake: 2, spam: 1 } → "Fake or made up ×2 · Spam or ads ×1" */
const reasonsText = (reasons = {}) =>
  Object.entries(reasons)
    .map(([id, n]) => `${REASON_LABEL[id] || id} ×${n}`)
    .join(' · ') || 'Hidden automatically';
const handleOf = (u) => u?.username || u?.name || 'someone';

/**
 * Moderators: what reports (or the server's automatic checks) hid in a community. For each one:
 *   Restore     → back to visible (reports alone won't hide it again)
 *   Remove      → gone for everyone
 *   Ban author  → they can't post or comment here any more
 * Every action is logged on the server.
 */
export default function ModQueueScreen({ navigation, route }) {
  const communityId = route.params?.communityId;
  const community = getCommunity(communityId);
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const { reloadFeeds } = useCommunities();
  const [queue, setQueue] = useState(null); // null = loading; { posts, comments }
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    try {
      setQueue(await api.getModQueue(communityId));
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }, [communityId]);
  useFocusEffect(
    useCallback(() => {
      load();
      return () => reloadFeeds(communityId); // the feed may have changed
    }, [load, reloadFeeds, communityId])
  );

  /** Runs an action, then takes the item off the list. */
  const act = async (kind, id, run) => {
    try {
      await run();
      setQueue((q) => ({ ...q, [kind]: q[kind].filter((x) => x._id !== id) }));
    } catch (e) {
      Alert.alert('Something went wrong', e?.response?.data?.message || 'Please try again.');
    }
  };
  const confirm = (title, message, button, onPress) =>
    Alert.alert(title, message, [
      { text: 'Cancel', style: 'cancel' },
      { text: button, style: 'destructive', onPress },
    ]);
  const banAuthor = (item) =>
    confirm(
      `Ban u/${handleOf(item.user)}?`,
      'They can still read this community but can no longer post or comment here.',
      'Ban',
      async () => {
        try {
          await api.setCommunityBan(communityId, item.user._id, true, 'From the review queue');
          Alert.alert('Banned', `u/${handleOf(item.user)} can no longer post or comment here.`);
        } catch (e) {
          Alert.alert('Something went wrong', e?.response?.data?.message || 'Please try again.');
        }
      }
    );

  // A plain function (not a component made inside render), so cards aren't rebuilt each time.
  const renderItem = ({ kind, item, title, text }) => (
    <View key={item._id} style={styles.card}>
      <Text style={styles.meta}>
        u/{handleOf(item.user)} · {reasonsText(item.reasons)}
      </Text>
      {title ? <Text style={styles.title}>{title}</Text> : null}
      {text ? (
        <Text style={styles.body} numberOfLines={4}>
          {text}
        </Text>
      ) : null}
      <View style={styles.actions}>
        <Pressable
          style={[styles.btn, styles.btnMain]}
          onPress={() =>
            act(kind, item._id, () =>
              kind === 'posts'
                ? api.restoreCommunityPost(item._id)
                : api.restoreCommunityComment(item._id)
            )
          }
        >
          <Text style={[styles.btnText, { color: colors.inkContrast }]}>Restore</Text>
        </Pressable>
        <Pressable
          style={styles.btn}
          onPress={() =>
            confirm('Remove it?', 'It will be removed for everyone.', 'Remove', () =>
              act(kind, item._id, () =>
                kind === 'posts'
                  ? api.deleteCommunityPost(item._id)
                  : api.deleteCommunityComment(item._id)
              )
            )
          }
        >
          <Text style={[styles.btnText, { color: colors.error }]}>Remove</Text>
        </Pressable>
        {item.user?._id ? (
          <Pressable style={styles.btn} onPress={() => banAuthor(item)}>
            <Text style={styles.btnText}>Ban author</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );

  const empty = queue && !queue.posts.length && !queue.comments.length;
  return (
    <View style={styles.container}>
      <Header
        title={`Review · c/${community?.handle || communityId}`}
        onBack={() => navigation.goBack()}
      />
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: SPACING.xl + insets.bottom }]}
      >
        {failed ? (
          <Text style={styles.note}>Could not load the queue. Pull back and try again.</Text>
        ) : null}
        {!queue && !failed ? <ActivityIndicator color={colors.textMuted} /> : null}
        {empty ? <Text style={styles.note}>Nothing to review. All clear.</Text> : null}

        {queue?.posts.length ? <Text style={styles.section}>Hidden posts</Text> : null}
        {queue?.posts.map((p) =>
          renderItem({ kind: 'posts', item: p, title: p.title, text: p.body })
        )}

        {queue?.comments.length ? <Text style={styles.section}>Hidden comments</Text> : null}
        {queue?.comments.map((c) =>
          renderItem({ kind: 'comments', item: c, title: `On: ${c.postTitle}`, text: c.text })
        )}
      </ScrollView>
    </View>
  );
}

function getStyles(colors) {
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    content: {
      padding: SPACING.lg,
      gap: SPACING.md,
      width: '100%',
      maxWidth: LAYOUT.contentMaxWidth,
      alignSelf: 'center',
    },
    section: {
      ...FONTS.bold,
      fontSize: 16,
      lineHeight: 21,
      color: colors.ink,
      marginTop: SPACING.sm,
    },
    card: {
      padding: SPACING.md,
      borderRadius: RADIUS.md,
      backgroundColor: colors.surfaceMuted,
      gap: 6,
    },
    meta: { ...FONTS.body, fontSize: 12, lineHeight: 16, color: colors.textMuted },
    title: { ...FONTS.semibold, fontSize: 15, lineHeight: 20, color: colors.ink },
    body: { ...FONTS.body, fontSize: 14, lineHeight: 20, color: colors.text },
    actions: { flexDirection: 'row', gap: SPACING.sm, marginTop: SPACING.sm },
    btn: {
      paddingHorizontal: SPACING.md,
      paddingVertical: 8,
      borderRadius: RADIUS.pill,
      borderWidth: 1,
      borderColor: colors.divider,
    },
    btnMain: { backgroundColor: colors.ink, borderColor: colors.ink },
    btnText: { ...FONTS.semibold, fontSize: 13, lineHeight: 18, color: colors.text },
    note: {
      ...FONTS.body,
      fontSize: 14,
      lineHeight: 19,
      color: colors.textMuted,
      textAlign: 'center',
    },
  });
}
