import React, { useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  ActivityIndicator,
  Pressable,
  Alert,
  StyleSheet,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Header from '../../../components/Header';
import { useTheme } from '../../../hooks/useTheme';
import { useAuth } from '../../../hooks/useAuth';
import { useRequireAuth } from '../../../hooks/useRequireAuth';
import { useKeyboardInset } from '../../../hooks/useKeyboardInset';
import { useOpenProfile } from '../../../hooks/useOpenProfile';
import { PAD, T } from '../components/sections/layout';
import DiscussionHeader from './DiscussionHeader';
import DiscussionComment from './DiscussionComment';
import DiscussionComposer from './DiscussionComposer';
import { useQuestionDiscussion } from './useQuestionDiscussion';
import { useMentionDraft } from './useMentionDraft';
import { useDiscussionQuestion } from './useDiscussionQuestion';

/**
 * Question of the day, discussed: the live split, a filter by pick, what
 * travellers say (newest first, with @mentions) and a box to add yours.
 * Params: { question } from Home, or { questionId } from a mention notification.
 */
export default function QuestionDiscussionScreen({ navigation, route }) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { isSignedIn, requireAuth } = useRequireAuth(navigation);
  const openProfile = useOpenProfile();
  const { question, state } = useDiscussionQuestion(route.params);
  const d = useQuestionDiscussion(question?.id, user);
  const draft = useMentionDraft(d.items, user?._id);
  const keyboard = useKeyboardInset(); // the composer rides on top of the keyboard

  const signIn = useCallback(
    () => requireAuth({ name: 'QuestionDiscussion', params: route.params }),
    [requireAuth, route.params]
  );
  const askDelete = useCallback(
    (c) =>
      Alert.alert('Delete comment?', 'This can’t be undone.', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: () => d.remove(c) },
      ]),
    [d]
  );
  const reply = useCallback(
    (person) => (isSignedIn ? draft.replyTo(person) : signIn()),
    [isSignedIn, draft, signIn]
  );

  if (!question) {
    return (
      <View style={[styles.flex, { backgroundColor: colors.background }]}>
        <Header title="Discussion" onBack={navigation.goBack} />
        {state === 'loading' ? (
          <ActivityIndicator style={styles.state} color={colors.textMuted} />
        ) : (
          <Text style={[T.subtitle, styles.state, styles.center, { color: colors.textMuted }]}>
            This discussion has closed. Today’s question is on Home.
          </Text>
        )}
      </View>
    );
  }

  const empty = d.loading ? (
    <ActivityIndicator style={styles.state} color={colors.textMuted} />
  ) : d.error ? (
    <Pressable onPress={d.retry} style={styles.state} accessibilityRole="button">
      <Text style={[T.subtitle, styles.center, { color: colors.textMuted }]}>
        Couldn’t load the discussion. Tap to retry
      </Text>
    </Pressable>
  ) : (
    <Text style={[T.subtitle, styles.state, styles.center, { color: colors.textMuted }]}>
      {d.pick ? 'No comments from this side yet.' : 'No one has said anything yet. Start it off.'}
    </Text>
  );

  return (
    <View style={[styles.flex, { backgroundColor: colors.background }]}>
      <Header title="Discussion" onBack={navigation.goBack} />
      <View style={styles.flex}>
        <FlatList
          // Render a few screens of rows, not the default 21 (smoother on Android).
          initialNumToRender={10}
          windowSize={7}
          data={d.items}
          keyExtractor={(c) => c.id}
          renderItem={({ item }) => (
            <DiscussionComment
              comment={item}
              myPick={question.myVote}
              onDelete={askDelete}
              onReply={reply}
              onOpenUser={openProfile}
            />
          )}
          ListHeaderComponent={
            <DiscussionHeader
              question={question}
              total={d.total}
              pick={d.pick}
              onPick={d.setPick}
            />
          }
          ListEmptyComponent={empty}
          onEndReached={d.loadMore}
          onEndReachedThreshold={0.4}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.list}
        />
        <DiscussionComposer
          me={user}
          signedIn={isSignedIn}
          sending={d.sending}
          draft={draft}
          onSend={d.post}
          onNeedAuth={signIn}
          bottom={keyboard > 0 ? keyboard : insets.bottom}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  list: { paddingBottom: 16 },
  state: { paddingHorizontal: PAD, paddingVertical: 32 },
  center: { textAlign: 'center' },
});
