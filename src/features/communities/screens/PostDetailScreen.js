import React, { useCallback, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import {
  View,
  Text,
  TextInput,
  ScrollView,
  Pressable,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Send } from 'lucide-react-native';
import Header from '../../../components/Header';
import PostCard from '../components/PostCard';
import CommentRow from '../components/CommentRow';
import JoinButton from '../components/JoinButton';
import {
  useCommunities,
  useCommunityActions,
  useCommunityData,
} from '../../../hooks/useCommunities';
import { useTheme } from '../../../hooks/useTheme';
import { getCommunity } from '../../../data/communities';
import { SPACING, RADIUS, FONTS, LAYOUT } from '../../../theme';
import { WRITING_INPUT } from '../../../components/writingInput';

/** A single post with its full text and comment thread, plus a comment box. */
export default function PostDetailScreen({ navigation, route }) {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { toggleJoin, addComment } = useCommunityActions();
  const { getPostById, isJoined } = useCommunityData();
  const { loadPost, loadMoreComments } = useCommunities();
  const postId = route.params?.postId;
  useFocusEffect(
    useCallback(() => {
      loadPost(postId);
      const t = setInterval(() => loadPost(postId), 15000);
      return () => clearInterval(t);
    }, [postId, loadPost])
  );
  const [text, setText] = useState('');
  const styles = getStyles(colors);

  const post = getPostById(route.params?.postId);
  const community = post && getCommunity(post.communityId);
  if (!post || !community) return <View style={styles.container} />;

  const joined = isJoined(community.id);
  const send = () => {
    if (!text.trim()) return;
    const body = text.trim();
    setText('');
    addComment(post.id, body);
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <Header title={`c/${community.handle}`} onBack={() => navigation.goBack()} />
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        // Comments come 30 at a time: near the bottom → the next 30.
        onScroll={({ nativeEvent: e }) => {
          const fromBottom =
            e.contentSize.height - (e.contentOffset.y + e.layoutMeasurement.height);
          if (fromBottom < 600) loadMoreComments(post.id);
        }}
        scrollEventThrottle={100}
      >
        <PostCard post={post} community={community} full />

        <Text style={styles.commentsTitle}>
          Comments <Text style={styles.count}>{post.commentCount}</Text>
        </Text>
        {post.comments.map((comment) => (
          <CommentRow key={comment.id} comment={comment} />
        ))}
        {/* More comments to load: they come as you scroll (spinner). */}
        {post.commentsCursor ? (
          <ActivityIndicator style={{ marginVertical: 16 }} color={colors.textMuted} />
        ) : null}
      </ScrollView>

      <View style={[styles.bar, { paddingBottom: SPACING.sm + insets.bottom }]}>
        {joined ? (
          <>
            <TextInput
              {...WRITING_INPUT} // keyboard autocorrect (Gboard too)
              style={styles.input}
              value={text}
              onChangeText={setText}
              placeholder="Add a comment"
              placeholderTextColor={colors.textMuted}
              onSubmitEditing={send}
              returnKeyType="send"
            />
            <Pressable
              style={[styles.send, !text.trim() && { opacity: 0.4 }]}
              onPress={send}
              accessibilityLabel="Send comment"
            >
              <Send size={18} color={colors.inkContrast} />
            </Pressable>
          </>
        ) : (
          <View style={styles.joinPrompt}>
            <Text style={styles.joinText}>Join c/{community.handle} to comment</Text>
            <JoinButton compact joined={false} onPress={() => toggleJoin(community.id)} />
          </View>
        )}
      </View>
    </KeyboardAvoidingView>
  );
}

function getStyles(colors) {
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    content: {
      padding: SPACING.md + 4,
      paddingBottom: SPACING.xl,
      width: '100%',
      maxWidth: LAYOUT.contentMaxWidth,
      alignSelf: 'center',
    },
    commentsTitle: {
      ...FONTS.bold,
      fontSize: 18,
      lineHeight: 23,
      color: colors.ink,
      marginTop: SPACING.xl,
      marginBottom: SPACING.sm,
    },
    count: { color: colors.textMuted },
    more: {
      ...FONTS.semibold,
      fontSize: 14,
      lineHeight: 19,
      color: colors.textMuted,
      textAlign: 'center',
      paddingVertical: SPACING.md,
    },
    bar: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: SPACING.sm,
      paddingHorizontal: SPACING.md,
      paddingTop: SPACING.sm,
      borderTopWidth: 1,
      borderTopColor: colors.divider,
      backgroundColor: colors.background,
    },
    input: {
      flex: 1,
      ...FONTS.body,
      fontSize: 14,
      color: colors.text,
      backgroundColor: colors.surfaceMuted,
      borderRadius: RADIUS.pill,
      paddingHorizontal: SPACING.md,
      paddingVertical: 11,
    },
    send: {
      width: 42,
      height: 42,
      borderRadius: 21,
      backgroundColor: colors.ink,
      alignItems: 'center',
      justifyContent: 'center',
    },
    joinPrompt: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingVertical: 4,
    },
    joinText: { ...FONTS.semibold, fontSize: 14, lineHeight: 19, color: colors.text },
  });
}
